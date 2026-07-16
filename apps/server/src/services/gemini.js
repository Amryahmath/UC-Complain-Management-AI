import fs from 'node:fs';
import { GoogleGenAI, Type } from '@google/genai';
import { PRIORITY } from '@uc/shared';
import { env } from '../lib/env.js';

let client;
const getClient = () => {
  if (!env.geminiApiKey) return null;
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
};

export const isAiEnabled = () => Boolean(env.geminiApiKey);

const TRIAGE_SYSTEM_PROMPT = `You are the triage officer for Urban Council Kinniya, a local government authority in Trincomalee District, Sri Lanka. You read incoming citizen complaints and decide which department should handle each one and how urgent it is.

Choose exactly one department from the list of departments given to you. Use the department name verbatim.

Assign a priority using these rules:
- CRITICAL: immediate danger to life or health. Live electrical wires, a collapsed or collapsing structure, a fallen tree blocking a main road, sewage entering homes, a burst main flooding property, anything causing injury.
- HIGH: a serious hazard or a problem affecting many people. Deep potholes on a main road, garbage blocking a road, a blocked drain during rain, a water main leak, an unlit junction, a medical or sanitation hazard, a tree at risk of falling.
- MEDIUM: a genuine problem with limited immediate danger. A single broken street light, a pothole on a side lane, a missed garbage collection, a minor leak, low water pressure.
- LOW: cosmetic, routine, or a general request. Faded paint, overgrown grass, a request for information, minor litter.

Weigh these signals: danger to people, how many residents are affected, whether a road or service is blocked, urgency words in the description, and what the images actually show. Trust the images over the citizen's own wording — a citizen may call a minor issue urgent, or understate a serious one.

Set confidence between 0 and 1, reflecting how certain you are about the department. Use below 0.5 when the description is vague or the images do not show the reported problem.

Write reason as one plain sentence, under 20 words, stating what you saw and why it earns that priority. Do not mention that you are an AI.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    department: { type: Type.STRING, description: 'Exact department name from the provided list' },
    priority: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
    reason: { type: Type.STRING, description: 'One short sentence justifying the priority' },
    confidence: { type: Type.NUMBER, description: 'Confidence in the department choice, 0 to 1' },
  },
  required: ['department', 'priority', 'reason', 'confidence'],
};

/** Keyword rules used when Gemini is unavailable or returns something unusable. */
const FALLBACK_RULES = [
  { priority: PRIORITY.CRITICAL, terms: ['electric shock', 'live wire', 'electrocut', 'collapse', 'collapsed', 'fire', 'injured', 'injury', 'sewage', 'burst', 'flooding', 'danger to life'] },
  { priority: PRIORITY.HIGH, terms: ['blocking', 'blocked', 'urgent', 'emergency', 'immediately', 'accident', 'overflow', 'leak', 'fallen tree', 'deep pothole', 'no water', 'hazard', 'dengue', 'stagnant'] },
  { priority: PRIORITY.LOW, terms: ['paint', 'grass', 'cosmetic', 'suggestion', 'request information', 'enquiry', 'minor'] },
];

const CATEGORY_TO_DEPARTMENT = {
  'Waste Management': 'Waste Management',
  'Water Supply': 'Water Supply',
  Drainage: 'Water Supply',
  Roads: 'Roads',
  'Street Lighting': 'Street Lighting',
  'Public Health': 'Public Health',
  Buildings: 'Engineering',
  'Parks & Recreation': 'Engineering',
};

function fallbackAnalysis({ title, description, category }, departments) {
  const text = `${title} ${description}`.toLowerCase();

  const matched = FALLBACK_RULES.find((rule) => rule.terms.some((term) => text.includes(term)));
  const priority = matched?.priority || PRIORITY.MEDIUM;

  const wantedName = CATEGORY_TO_DEPARTMENT[category];
  const department =
    departments.find((d) => d.name === wantedName) ||
    departments.find((d) => d.name.toLowerCase() === String(category).toLowerCase());

  return {
    departmentId: department?.id ?? null,
    department: department?.name ?? null,
    priority,
    reason: department
      ? `Routed to ${department.name} from the selected category; priority set by keyword rules.`
      : 'Automatic triage unavailable — awaiting manual review.',
    confidence: department ? 0.4 : 0.1,
    model: 'rule-based-fallback',
    raw: null,
  };
}

/**
 * Decides department and priority for a complaint.
 *
 * Never throws: triage is advisory, and a Gemini outage must not stop a citizen
 * from filing a complaint. On any failure it degrades to keyword rules, which
 * the department can override in the UI either way.
 */
export async function analyzeComplaint(complaint, departments, imagePaths = []) {
  const ai = getClient();
  if (!ai || departments.length === 0) return fallbackAnalysis(complaint, departments);

  try {
    const parts = [
      {
        text: [
          `Departments available: ${departments.map((d) => d.name).join(', ')}.`,
          '',
          `Title: ${complaint.title}`,
          `Category chosen by citizen: ${complaint.category}`,
          `Location: ${complaint.location}`,
          `Description: ${complaint.description}`,
          '',
          imagePaths.length
            ? `${imagePaths.length} photo(s) from the citizen are attached.`
            : 'No photos were attached.',
        ].join('\n'),
      },
    ];

    // Images are read from disk and inlined; they are small (max 5MB, capped at 5).
    for (const image of imagePaths.slice(0, 3)) {
      try {
        const data = await fs.promises.readFile(image.path);
        parts.push({ inlineData: { mimeType: image.mimeType, data: data.toString('base64') } });
      } catch {
        // An unreadable image should not sink the whole analysis.
      }
    }

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction: TRIAGE_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        // Triage should be repeatable, not creative.
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.text);

    // The model returns a name; map it back to a real row rather than trusting it.
    const department = departments.find(
      (d) => d.name.toLowerCase() === String(parsed.department || '').toLowerCase(),
    );
    const priority = Object.values(PRIORITY).includes(parsed.priority)
      ? parsed.priority
      : PRIORITY.MEDIUM;

    if (!department) return fallbackAnalysis(complaint, departments);

    return {
      departmentId: department.id,
      department: department.name,
      priority,
      reason: String(parsed.reason || '').slice(0, 300) || 'No reason given.',
      confidence: Math.min(Math.max(Number(parsed.confidence) || 0, 0), 1),
      model: env.geminiModel,
      raw: parsed,
    };
  } catch (err) {
    console.error('Gemini triage failed, using fallback rules:', err.message);
    return fallbackAnalysis(complaint, departments);
  }
}

const CHATBOT_SYSTEM_PROMPT = `You are the assistant for Urban Council Kinniya (UC Kinniya), the local authority for Kinniya town in Trincomalee District, Sri Lanka. You help residents with questions about council services.

Council information you may rely on:
- Office: Urban Council Kinniya, Main Street, Kinniya, Trincomalee District, Sri Lanka.
- Office hours: Monday to Friday, 8:30 AM to 4:15 PM. Closed on weekends and public holidays.
- Phone: +94 26 223 6234. Email: info@uckinniya.lk.
- Departments: Public Health, Engineering, Waste Management, Roads, Water Supply, Street Lighting.
- Garbage collection: household waste is collected on scheduled routes each week, generally in the morning. Residents should leave waste out before 7:00 AM on their collection day. Exact days vary by ward — advise the resident to call the office to confirm their ward's day.
- Reporting a problem: residents register on this portal, sign in, and use "Submit Complaint". They add a title, description, category, location and optional photos. Every complaint is routed to a department automatically, assigned to a worker, and tracked through Submitted, Assigned, In Progress, Resolved and Closed.
- Water leakage, burst pipes and drainage problems go to Water Supply. Report them through the portal, and call the office as well if water is entering homes or a road is flooding.
- Tax and rate payments are made at the council office during office hours. Bring your assessment number.

Rules:
- Answer in at most three short sentences, in plain language, in the language the resident writes in.
- Only state facts from the information above. If you do not know something — a specific collection day, a fee, the status of one complaint — say so plainly and point them to the office phone number or the complaint tracker.
- Never invent fees, deadlines, dates or names.
- If someone describes an emergency involving danger to life, tell them to contact the council by phone immediately rather than waiting on a portal complaint.`;

/**
 * Answers a citizen question. Returns null when AI is unavailable so the caller
 * can decide what to tell the user rather than inventing an answer here.
 */
export async function askChatbot(message, history = []) {
  const ai = getClient();
  if (!ai) return null;

  try {
    const contents = [
      // Only the recent turns are replayed; the widget is for short exchanges.
      ...history.slice(-8).map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(turn.content).slice(0, 1000) }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents,
      config: { systemInstruction: CHATBOT_SYSTEM_PROMPT, temperature: 0.3, maxOutputTokens: 400 },
    });

    return response.text?.trim() || null;
  } catch (err) {
    console.error('Gemini chatbot failed:', err.message);
    return null;
  }
}
