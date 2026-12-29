import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTodayISO, isValidISODate } from "@/lib/date-utils";

const requestSchema = z.object({
  rawText: z.string().trim().min(10, "Please paste at least a short note (10+ characters).").max(20000),
  clientHint: z.string().trim().max(120).optional(),
  referenceDate: z.string().optional(),
  existingClients: z.array(z.string().trim().max(120)).max(50).optional(),
});

const rawActionSchema = z.object({
  title: z.string().min(1),
  owner: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  dueDateNote: z.string().nullable().optional(),
  priority: z.enum(["high", "medium", "low"]).catch("medium"),
  confidence: z.enum(["high", "needs-review"]).catch("needs-review"),
  sourceQuote: z.string().catch(""),
});

const geminiOutputSchema = z.object({
  noteTitle: z.string().min(1),
  suggestedClient: z.string().min(1),
  summary: z.string().min(1),
  riskFlag: z.string().nullable().optional(),
  actionItems: z.array(rawActionSchema),
});

const responseJsonSchema = {
  type: "OBJECT",
  properties: {
    noteTitle: {
      type: "STRING",
      description: "A concise 3-7 word title describing this note.",
    },
    suggestedClient: {
      type: "STRING",
      description:
        "Client or project name mentioned in the note. Reuse an existing client name if it matches. Use 'Unassigned' if no client or project can be determined.",
    },
    summary: {
      type: "STRING",
      description: "A tight 2-3 sentence summary of key context, decisions, and outcomes.",
    },
    riskFlag: {
      type: "STRING",
      nullable: true,
      description:
        "A short single-sentence warning if the note mentions a blocker, ambiguity, scope change, or risk. Null if none.",
    },
    actionItems: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: {
            type: "STRING",
            description: "Clear, actionable task starting with a verb.",
          },
          owner: {
            type: "STRING",
            nullable: true,
            description:
              "Person explicitly named as responsible. MUST be null if the note does not clearly assign a specific owner. Never guess or invent an owner.",
          },
          dueDate: {
            type: "STRING",
            nullable: true,
            description:
              "Resolved ISO calendar date YYYY-MM-DD relative to the reference date. MUST be null if no concrete date or weekday/relative date is given. Never invent dates.",
          },
          dueDateNote: {
            type: "STRING",
            nullable: true,
            description:
              "Original vague timing phrase from the note (e.g. 'ASAP', 'early next month', 'after launch') when a concrete date is absent or uncertain. Otherwise null.",
          },
          priority: {
            type: "STRING",
            enum: ["high", "medium", "low"],
            description: "Task urgency based on business impact and deadlines mentioned in the note.",
          },
          confidence: {
            type: "STRING",
            enum: ["high", "needs-review"],
            description:
              "Use 'needs-review' if owner is missing, date is vague/ambiguous, the task was discussed loosely, or the speaker changed their mind.",
          },
          sourceQuote: {
            type: "STRING",
            description: "Short verbatim quote (max ~20 words) from the note justifying this action item.",
          },
        },
        required: [
          "title",
          "owner",
          "dueDate",
          "dueDateNote",
          "priority",
          "confidence",
          "sourceQuote",
        ],
      },
    },
  },
  required: ["noteTitle", "suggestedClient", "summary", "riskFlag", "actionItems"],
};

function buildPrompt(params: {
  rawText: string;
  clientHint?: string;
  referenceDate: string;
  existingClients: string[];
}): string {
  const { rawText, clientHint, referenceDate, existingClients } = params;

  const clientContext = existingClients.length
    ? `Existing clients/projects in workspace: ${existingClients.join(", ")}.`
    : "No existing clients/projects in workspace yet.";

  const hintContext = clientHint
    ? `The user selected client/project: "${clientHint}". Prefer this name unless the note clearly contradicts it.`
    : "No client/project was pre-selected; infer one only if clearly named, otherwise use 'Unassigned'.";

  return [
    "You are an AI client-project organiser for a small AI consultancy.",
    "Extract a concise summary and structured action items from messy client notes, transcripts, voice-note dumps, or emails.",
    "",
    `Reference date for resolving relative dates (e.g. 'tomorrow', 'this Friday', 'next Wednesday'): ${referenceDate}.`,
    clientContext,
    hintContext,
    "",
    "Strict accuracy rules:",
    "1. NEVER invent an owner. If nobody is explicitly assigned (e.g. 'someone should check' or passive voice like 'needs to be updated'), set owner to null and confidence to 'needs-review'.",
    "2. NEVER invent a due date. If timing is vague (e.g. 'ASAP', 'early next month', 'sometime after launch'), set dueDate to null, copy the phrase into dueDateNote, and set confidence to 'needs-review'.",
    "3. DO NOT create open action items for work explicitly marked as already completed or cancelled. Mention completed work in the summary instead.",
    "4. If the note changes its mind mid-way (e.g. 'let's use Slack... actually no, keep it on email'), extract only the final decision as the action item.",
    "5. Provide a short verbatim sourceQuote from the raw note for every action item so a human can verify your work.",
    "6. Keep titles crisp, practical, and starting with a verb.",
    "",
    "Raw note:",
    '"""',
    rawText,
    '"""',
  ].join("\n");
}

function normalizeOwner(owner: string | null | undefined): string | null {
  if (!owner) return null;
  const cleaned = owner.trim();
  const vague = new Set(["", "null", "none", "n/a", "tbd", "unknown", "unassigned", "team", "someone"]);
  if (vague.has(cleaned.toLowerCase())) return null;
  return cleaned;
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Copy .env.example to .env.local, add your Gemini API key, and restart the dev server.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsedReq = requestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      { error: parsedReq.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  const referenceDate = isValidISODate(parsedReq.data.referenceDate)
    ? parsedReq.data.referenceDate!
    : getTodayISO();

  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const candidateModels = Array.from(
    new Set(
      [
        configuredModel,
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-2.5-flash-lite",
        "gemini-3-flash-preview",
      ].filter((m): m is string => Boolean(m))
    )
  );

  const prompt = buildPrompt({
    rawText: parsedReq.data.rawText,
    clientHint: parsedReq.data.clientHint || undefined,
    referenceDate,
    existingClients: parsedReq.data.existingClients ?? [],
  });

  const requestBody = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: responseJsonSchema,
    },
  });

  try {
    let geminiRes: Response | null = null;
    let model = candidateModels[0];
    let lastErrorText = "";

    for (const candidate of candidateModels) {
      model = candidate;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        candidate
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
      });

      if (res.ok) {
        geminiRes = res;
        break;
      }

      lastErrorText = await res.text();
      if (res.status === 404) {
        // Model name not found/retired on this endpoint; try next fallback model.
        continue;
      }
      geminiRes = res;
      break;
    }

    if (!geminiRes || !geminiRes.ok) {
      const status = geminiRes?.status ?? 404;
      if (status === 429) {
        return NextResponse.json(
          { error: "Gemini API rate limit reached. Wait a moment and try again." },
          { status: 429 }
        );
      }
      if (status === 401 || status === 403) {
        return NextResponse.json(
          { error: "Gemini API rejected your key. Check GEMINI_API_KEY in your environment variables." },
          { status: 401 }
        );
      }
      let apiDetail = "";
      try {
        const errJson = JSON.parse(lastErrorText) as { error?: { message?: string } };
        if (errJson.error?.message) apiDetail = ` (${errJson.error.message})`;
      } catch {
        // ignore non-JSON error body
      }
      console.error("Gemini API error:", status, lastErrorText);
      return NextResponse.json(
        { error: `Gemini API returned HTTP ${status}${apiDetail}` },
        { status: 502 }
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawJsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJsonText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Try again or shorten the note." },
        { status: 502 }
      );
    }

    const parsedModelJson = JSON.parse(rawJsonText);
    const validated = geminiOutputSchema.safeParse(parsedModelJson);
    if (!validated.success) {
      console.error("Validation error on Gemini output:", validated.error.flatten());
      return NextResponse.json(
        { error: "AI returned data in an unexpected format. Please try again." },
        { status: 502 }
      );
    }

    const data = validated.data;

    return NextResponse.json({
      noteTitle: data.noteTitle.trim(),
      suggestedClient: (parsedReq.data.clientHint || data.suggestedClient || "Unassigned").trim(),
      summary: data.summary.trim(),
      riskFlag: data.riskFlag?.trim() || null,
      modelUsed: model,
      actionItems: data.actionItems.map((item) => {
        const owner = normalizeOwner(item.owner);
        const dueDate = item.dueDate && isValidISODate(item.dueDate) ? item.dueDate : null;
        const needsReview = item.confidence === "needs-review" || owner === null || dueDate === null;

        return {
          id: crypto.randomUUID(),
          title: item.title.trim(),
          owner,
          dueDate,
          dueDateNote: item.dueDateNote?.trim() || null,
          priority: item.priority,
          confidence: needsReview ? "needs-review" : "high",
          sourceQuote: item.sourceQuote.trim(),
        };
      }),
    });
  } catch (err) {
    console.error("Extraction failed:", err);
    return NextResponse.json(
      { error: "Unexpected error while calling Gemini API." },
      { status: 500 }
    );
  }
}
