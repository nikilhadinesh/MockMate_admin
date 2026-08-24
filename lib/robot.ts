// lib/robot.ts
// Pi robot ku HTTP calls anupa oru chinna helper — /speak, /led, /head-move
// ROBOT_PI_URL env var la Pi oda base URL vekkanum, e.g. http://192.168.1.50:5000

const ROBOT_BASE_URL = process.env.ROBOT_PI_URL || "http://192.168.1.50:5000";

async function robotPost(path: string, body: Record<string, unknown>) {
  try {
    const res = await fetch(`${ROBOT_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Pi konjam slow ah irukkalam, so reasonable timeout
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error(`Robot call failed: ${path}`, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    // Robot offline aayirundhaalum, session flow break aaga koodadhu
    console.error(`Robot unreachable at ${path}:`, err);
    return false;
  }
}

export async function robotSpeak(text: string) {
  return robotPost("/speak", { text });
}

export async function robotSetLed(color: "blue" | "green" | "red") {
  return robotPost("/led", { color });
}

export async function robotMoveHead(pan: number, tilt: number) {
  return robotPost("/head-move", { pan, tilt });
}

// Question sonna udane green (listening) ku maathrom — convenience wrapper
export async function speakThenListen(text: string) {
  const spokeOk = await robotSpeak(text);
  await robotSetLed("green");
  return spokeOk;
}