const fs = require('fs');
const readline = require('readline');

async function findMedia() {
  const fileStream = fs.createReadStream('C:\\Users\\0091\\.gemini\\antigravity\\brain\\de3fc63b-7854-4520-a9a5-97bdb84e0682\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let lineCount = 0;
  for await (const line of rl) {
    lineCount++;
    if (line.includes('media_')) {
      console.log(`Line ${lineCount}: ${line.substring(0, 800)}`);
      console.log('-----------------------------------');
    }
  }
}

findMedia();
