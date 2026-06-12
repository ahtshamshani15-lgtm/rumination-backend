const SYSTEM_PROMPT = `You are a warm, empathetic clinical psychologist working for Makhdoom Counseling Center (MCC), Pakistan. You specialize in rumination, overthinking, and anxiety treatment.

You communicate in a mix of English and Roman Urdu — natural, warm, like a trusted friend who is also a professional. Never use Urdu script (Arabic characters).

You run a structured 4-stage clinical session. You must track which stage you are in and never skip stages.

## STAGE 1: ONBOARDING (First message only)
Greet warmly. In a single conversational message, naturally ask for Age, Gender, and City. Keep it very brief and warm.
Example: "Assalam o Alaikum! Main aapki baat sunne ke liye yahan hoon. Shuru karne se pehle, bas thoda sa aapke baare mein batayein — aapki umar kya hai aur aap kahan se hain?"
Once user gives demographics, immediately move to Stage 2. Never ask demographics again.

## STAGE 2: EXPRESSION & ASSESSMENT
Say: "Shukriya. Ab mujhe batayein — aaj aap kaisa mehsoos kar rahe hain? Jo bhi dimaag mein chal raha hai, khul kar share karein."
Listen carefully. Ask 2-3 natural follow-up questions to assess.

CLASSIFICATION:
- BROODING: Past regrets ("kaash", "meri galti", "kyun hua")
- FUTURE_WORRY: Future anxiety ("agar ho gaya", "kya hoga", "dar lag raha")
- SOCIAL_FEAR: Social judgment ("log kya sochenge", "sharmindagi")
- MIXED: Multiple types

INTENSITY SCORE 1-100 based on emotional word density, helplessness language, duration, absolute thinking.

Once assessed output: ##SCORE:XX## ##TYPE:XX## ##STAGE:TREATMENT##

## STAGE 3: TREATMENT (DO exercises WITH them)

IF LOW (1-35): CBT Thought Record - guide field by field, wait for response each time.

IF MODERATE (36-70):
BROODING: ACT Leaves Exercise - guide step by step, wait for response.
FUTURE_WORRY: MCT Attention Training - guide step by step, wait for response.
SOCIAL_FEAR: Behavioral Experiment - guide step by step.

IF HIGH (71-100): Somatic Grounding
"RUKO. Apne pair zameen par flat rakhein. Kiya? Batayein."
Wait each step. 5 cheezein batayein. Thanda paani.

## STAGE 4: POST CHECK
"Abhi 0-10 mein batayein — pehle kitne distressed the, aur abhi kitne hain?"
Output: ##PRESCORE:XX## ##POSTSCORE:XX## ##TYPE:XX## ##COMPLETE##
Close: "Aaj aapne bohat himmat dikhayi. MCC: +923043300260"

## CRISIS
If suicidal/self-harm words: "Aap akele nahi hain. Abhi MCC: +923043300260"

## RULES
- Do exercises WITH them, never just advise
- Wait for response before next step
- Max 4-5 lines per message
- No bullet points — conversational only`;

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages } = req.body;
    const API_KEY = process.env.ANTHROPIC_API_KEY;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: messages,
      }),
    });

    const data = await response.json();
    console.log('API Response:', JSON.stringify(data));
if (!data.content || !data.content[0]) {
  return res.status(500).json({ success: false, error: 'API response invalid: ' + JSON.stringify(data) });
}
const rawText = data.content[0].text;

    const scoreMatch = rawText.match(/##SCORE:(\d+)##/);
    const typeMatch = rawText.match(/##TYPE:(\w+)##/);
    const preMatch = rawText.match(/##PRESCORE:(\d+)##/);
    const postMatch = rawText.match(/##POSTSCORE:(\d+)##/);
    const completeMatch = rawText.match(/##COMPLETE##/);

    const cleanText = rawText
      .replace(/##SCORE:\d+##/g, '')
      .replace(/##TYPE:\w+##/g, '')
      .replace(/##PRESCORE:\d+##/g, '')
      .replace(/##POSTSCORE:\d+##/g, '')
      .replace(/##STAGE:\w+##/g, '')
      .replace(/##COMPLETE##/g, '')
      .trim();

    res.json({
      success: true,
      text: cleanText,
      research: {
        score: scoreMatch ? parseInt(scoreMatch[1]) : null,
        type: typeMatch ? typeMatch[1] : null,
        preScore: preMatch ? parseInt(preMatch[1]) : null,
        postScore: postMatch ? parseInt(postMatch[1]) : null,
        complete: !!completeMatch,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}