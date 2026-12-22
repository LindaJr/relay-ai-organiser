import { addDaysISO, getTodayISO } from "@/lib/date-utils";
import type { SampleNote, TrackerData } from "@/types/tracker";

export const SAMPLE_NOTES: SampleNote[] = [
  {
    id: "sample-1",
    label: "1. Kickoff Call Transcript",
    clientHint: "Vula Logistics",
    filename: "01-vula-logistics-kickoff.txt",
    description: "Clear owners, relative dates ('by Friday'), plus one vague post-launch task.",
    text: `Call notes - Vula Logistics AI Invoice Bot kickoff (attendees: Linda, Thabo, Priya)
Client wants to stop staff manually re-typing supplier PDFs into Xero.
- Linda to share the API integration diagram and rough timeline by this Friday.
- Thabo said he will send 20 anonymised sample supplier invoices from last quarter by next Tuesday.
- Priya will set up a sandbox Xero account and invite Linda - ASAP please, otherwise we're blocked on testing.
- Also someone should probably look at POPIA data retention wording sometime after the pilot launches.
- Side note: kickoff NDA was already signed and filed yesterday so we're good there.`,
  },
  {
    id: "sample-2",
    label: "2. Messy Voice-Note Dump",
    clientHint: "Joburg Roasters",
    filename: "02-joburg-roasters-voicenote.txt",
    description: "Typos, missing owners, no dates, and a mid-sentence change of mind.",
    text: `ok quick voice note after popping into Joburg Roasters cafe, super noisy sorry...
main thing is their whatsapp ordering bot keeps misunderstanding decaf oat flat whites. also we need to check the webhook logs because tuesday orders disappeared?
oh and ask sipho if he can... actually wait no, sipho is on leave till next month, maybe we just send the weekly report over email instead of slack like we talked about last week.
we really need to fix the prompt for modifier orders before the weekend rush, and somebody has to follow up about the missing menu spreadsheet. oh and they said the logo update is fine now, no changes needed.`,
  },
  {
    id: "sample-3",
    label: "3. Multi-Topic Client Email",
    clientHint: "Kasi Med Clinic",
    filename: "03-kasi-med-status-email.txt",
    description: "Passive voice, external vendor blocker, and already-done items to ignore.",
    text: `Subject: Re: Appointment reminder automation - quick update

Hi team,

Thanks for fixing the SMS sender ID last week — patients are seeing "KasiMed" properly now, so that's closed.

A few things still open on our side:
1. Our booking vendor (MedSync) still hasn't enabled read-only API access. Dr Mokoena will escalate to their account manager tomorrow (high priority — everything depends on this).
2. The patient consent message in isiZulu and Sesotho needs to be reviewed by our practice manager before go-live, ideally early next month.
3. Please prepare a short one-page handover guide for the front desk receptionists. No strict deadline yet, just before training starts.
4. Let's reschedule the weekly check-in to Thursday 10:00 — Linda, could you send the updated calendar invite?

Best,
Nomsa`,
  },
];

/**
 * Generates an optional, clearly-labeled demo workspace so reviewers can test
 * filtering, client grouping, overdue triage, and notes log even before adding
 * a GEMINI_API_KEY.
 */
export function buildDemoWorkspaceData(): TrackerData {
  const today = getTodayISO();
  const note1Id = "demo-note-vula";
  const note2Id = "demo-note-roasters";
  const note3Id = "demo-note-kasimed";

  return {
    version: 1,
    notes: [
      {
        id: note1Id,
        title: "Vula Logistics Invoice Bot Kickoff",
        client: "Vula Logistics",
        rawText: SAMPLE_NOTES[0].text,
        summary:
          "Vula Logistics wants to automate entering supplier PDF invoices into Xero. The NDA is already signed; next steps focus on sharing the integration diagram, sample invoices, and sandbox access before testing can begin.",
        riskFlag: "Testing is blocked until Priya sets up and shares the Xero sandbox account.",
        referenceDate: today,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: note2Id,
        title: "Joburg Roasters Bot Voice Note",
        client: "Joburg Roasters",
        rawText: SAMPLE_NOTES[1].text,
        summary:
          "Voice note flagging modifier parsing errors in the WhatsApp ordering bot and missing Tuesday order logs. Because Sipho is on leave, weekly reporting should switch from Slack to email; the logo update is resolved.",
        riskFlag: "Sipho is on leave until next month, leaving no confirmed owner for the menu follow-up.",
        referenceDate: today,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: note3Id,
        title: "Kasi Med Reminder Automation Update",
        client: "Kasi Med Clinic",
        rawText: SAMPLE_NOTES[2].text,
        summary:
          "The SMS sender ID fix is complete. Remaining items cover escalating MedSync API access, translating/reviewing consent copy, drafting a receptionist handover guide, and rescheduling the weekly check-in.",
        riskFlag: "Blocked on external vendor MedSync enabling read-only API access.",
        referenceDate: today,
        createdAt: new Date().toISOString(),
      },
    ],
    actionItems: [
      {
        id: "demo-item-1",
        noteId: note1Id,
        client: "Vula Logistics",
        title: "Share API integration diagram and rough timeline",
        owner: "Linda",
        dueDate: addDaysISO(today, 3),
        dueDateNote: null,
        priority: "high",
        confidence: "high",
        sourceQuote: "Linda to share the API integration diagram and rough timeline by this Friday.",
        done: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-2",
        noteId: note1Id,
        client: "Vula Logistics",
        title: "Send 20 anonymised sample supplier invoices from last quarter",
        owner: "Thabo",
        dueDate: addDaysISO(today, 6),
        dueDateNote: null,
        priority: "medium",
        confidence: "high",
        sourceQuote: "Thabo said he will send 20 anonymised sample supplier invoices from last quarter",
        done: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-3",
        noteId: note1Id,
        client: "Vula Logistics",
        title: "Set up sandbox Xero account and invite Linda",
        owner: "Priya",
        dueDate: null,
        dueDateNote: "ASAP",
        priority: "high",
        confidence: "needs-review",
        sourceQuote: "Priya will set up a sandbox Xero account and invite Linda - ASAP please",
        done: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-4",
        noteId: note1Id,
        client: "Vula Logistics",
        title: "Review POPIA data retention wording",
        owner: null,
        dueDate: null,
        dueDateNote: "sometime after the pilot launches",
        priority: "low",
        confidence: "needs-review",
        sourceQuote: "someone should probably look at POPIA data retention wording sometime after the pilot",
        done: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-5",
        noteId: note2Id,
        client: "Joburg Roasters",
        title: "Fix ordering bot prompt for modifier orders (e.g. decaf oat flat whites)",
        owner: null,
        dueDate: addDaysISO(today, -1),
        dueDateNote: "before the weekend rush",
        priority: "high",
        confidence: "needs-review",
        sourceQuote: "we really need to fix the prompt for modifier orders before the weekend rush",
        done: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-6",
        noteId: note2Id,
        client: "Joburg Roasters",
        title: "Check webhook logs for missing Tuesday orders",
        owner: null,
        dueDate: null,
        dueDateNote: null,
        priority: "high",
        confidence: "needs-review",
        sourceQuote: "we need to check the webhook logs because tuesday orders disappeared",
        done: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-7",
        noteId: note2Id,
        client: "Joburg Roasters",
        title: "Send weekly report over email instead of Slack",
        owner: null,
        dueDate: null,
        dueDateNote: null,
        priority: "medium",
        confidence: "needs-review",
        sourceQuote: "maybe we just send the weekly report over email instead of slack",
        done: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-8",
        noteId: note3Id,
        client: "Kasi Med Clinic",
        title: "Escalate read-only API access request to MedSync account manager",
        owner: "Dr Mokoena",
        dueDate: addDaysISO(today, 1),
        dueDateNote: null,
        priority: "high",
        confidence: "high",
        sourceQuote: "Dr Mokoena will escalate to their account manager tomorrow",
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-9",
        noteId: note3Id,
        client: "Kasi Med Clinic",
        title: "Review isiZulu and Sesotho patient consent message",
        owner: "Practice manager",
        dueDate: null,
        dueDateNote: "early next month",
        priority: "medium",
        confidence: "needs-review",
        sourceQuote: "needs to be reviewed by our practice manager before go-live, ideally early next month",
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-10",
        noteId: note3Id,
        client: "Kasi Med Clinic",
        title: "Prepare one-page handover guide for front desk receptionists",
        owner: null,
        dueDate: null,
        dueDateNote: "before training starts",
        priority: "low",
        confidence: "needs-review",
        sourceQuote: "Please prepare a short one-page handover guide... just before training starts",
        done: false,
        createdAt: new Date().toISOString(),
        completedAt: null,
      },
      {
        id: "demo-item-11",
        noteId: note3Id,
        client: "Kasi Med Clinic",
        title: "Send updated calendar invite for Thursday 10:00 weekly check-in",
        owner: "Linda",
        dueDate: addDaysISO(today, 0),
        dueDateNote: null,
        priority: "medium",
        confidence: "high",
        sourceQuote: "Let's reschedule the weekly check-in to Thursday 10:00 — Linda, could you send",
        done: true,
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      },
    ],
  };
}
