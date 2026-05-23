const fs = require('fs');
const readline = require('readline');

async function findDistinctMedia() {
  const fileStream = fs.createReadStream('C:\\Users\\0091\\.gemini\\antigravity\\brain\\de3fc63b-7854-4520-a9a5-97bdb84e0682\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  const seenMedia = new Set();
  let lineCount = 0;
  for await (const line of rl) {
    lineCount++;
    const match = line.match(/media_[a-zA-Z0-9_\-]+/g);
    if (match) {
      for (const m of match) {
        if (!seenMedia.has(m)) {
          seenMedia.add(m);
          try {
            const obj = JSON.parse(line);
            console.log(`[New Media]: ${m} at Line ${lineCount}, Step ${obj.step_index}`);
            if (obj.content) {
              console.log(`  Content: ${obj.content.substring(0, 300)}`);
            }
          } catch (e) {
            console.log(`[New Media]: ${m} at Line ${lineCount} (parse failed)`);
          }
          console.log('-----------------------------------');
        }
      }
    }
  }
  console.log("Distinct media search finished.");
}

findDistinctMedia();
