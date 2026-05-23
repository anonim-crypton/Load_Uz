const fs = require('fs');
const readline = require('readline');

async function correlateMedia() {
  const fileStream = fs.createReadStream('C:\\Users\\0091\\.gemini\\antigravity\\brain\\de3fc63b-7854-4520-a9a5-97bdb84e0682\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lastUserRequest = null;
  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      if (obj.source === 'USER_EXPLICIT' && obj.type === 'USER_INPUT') {
        lastUserRequest = obj.content;
      }
      if (obj.source === 'SYSTEM' && obj.type === 'PLANNER_RESPONSE' && line.includes('media_')) {
        // It might be a system message showing media details
        console.log(`[USER REQUEST]: ${lastUserRequest}\n[SYSTEM MEDIA]: ${line.substring(0, 300)}\n----------------------------------------`);
      }
      if (line.includes('media_de3fc63b') && line.includes('view_file')) {
        console.log(`[VIEW_FILE]: ${line.substring(0, 500)}\n----------------------------------------`);
      }
    } catch (e) {}
  }
}

correlateMedia();
