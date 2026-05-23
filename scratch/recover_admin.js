const fs = require('fs');
const readline = require('readline');

async function recover() {
    const fileStream = fs.createReadStream('C:\\Users\\0091\\.gemini\\antigravity\\brain\\de3fc63b-7854-4520-a9a5-97bdb84e0682\\.system_generated\\logs\\transcript.jsonl');
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    let bestContent = null;

    for await (const line of rl) {
        try {
            const entry = JSON.parse(line);
            if (entry.tool_calls) {
                for (const call of entry.tool_calls) {
                    if (call.function && (call.function.name === 'default_api:write_to_file' || call.function.name === 'default_api:replace_file_content' || call.function.name === 'default_api:multi_replace_file_content')) {
                        const args = JSON.parse(call.function.arguments);
                        if (args.TargetFile && args.TargetFile.includes('users/admin.py') || args.TargetFile && args.TargetFile.includes('users\\admin.py')) {
                            if (call.function.name === 'default_api:write_to_file' && args.CodeContent) {
                                bestContent = args.CodeContent;
                            }
                        }
                    }
                }
            }
        } catch (e) {}
    }

    if (bestContent) {
        fs.writeFileSync('C:\\Users\\0091\\Documents\\TezkorYukchiNew\\backend_django\\users\\admin.py', bestContent);
        console.log("Successfully recovered admin.py (length: " + bestContent.length + ")");
    } else {
        console.log("Could not find full write_to_file for admin.py in transcript.");
    }
}
recover();
