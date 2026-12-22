// A user's own OpenAI-compatible provider against a stubbed endpoint: the request it sends, the
// replies it accepts and how it fails over. Run with: node test/custom.test.mjs

const stored = {
  customProviders: [
    {
      id: "custom:llm",
      name: "My LLM",
      baseUrl: "https://llm.example/v1/",
      apiKey: "sk-test",
      model: "test-model",
      temperature: 0.2,
      maxTokens: 512,
      params: { top_p: 0.9 },
    },
    { id: "custom:local", name: "Local", baseUrl: "http://localhost:11434/v1/chat/completions", apiKey: "", model: "qwen" },
  ],
};
globalThis.chrome = {
  runtime: { onMessage: { addListener() {} } },
  storage: { local: { get: async (key) => ({ [key]: stored[key] }) } },
};

let failures = 0;
function check(name, condition, detail = "") {
  if (condition) console.log(`  ok   ${name}`);
  else {
    failures++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

// What the stub answers with, as the model's message content, or a whole Response.
let reply = null;
const requests = [];
const chat = (content) => Response.json({ choices: [{ message: { role: "assistant", content } }] });
globalThis.fetch = async (url, options) => {
  const { host } = new URL(url);
  if (host === "translate-pa.googleapis.com") {
    const [[texts]] = JSON.parse(options.body);
    return Response.json([texts.map((t) => `google:${t}`), texts.map(() => "zh-CN")]);
  }
  requests.push({ url, headers: options.headers, body: JSON.parse(options.body) });
  if (reply instanceof Response) return reply;
  if (typeof reply === "function") return reply(JSON.parse(options.body));
  return chat(reply);
};

const { translate, chatUrl, parseChatReply } = await import("../src/background.js");
const { usableProviders } = await import("../src/lib/settings.js");

console.log("chatUrl");
check("appends the path to a base URL", chatUrl("https://a.example/v1") === "https://a.example/v1/chat/completions");
check("drops a trailing slash first", chatUrl("https://a.example/v1/") === "https://a.example/v1/chat/completions");
check("keeps a full endpoint as it is",
  chatUrl("http://localhost:11434/v1/chat/completions") === "http://localhost:11434/v1/chat/completions");

console.log("\nparseChatReply");
const plain = parseChatReply('{"source":"zh","translations":["Hello"]}', 1);
check("reads a bare JSON object", plain.texts[0] === "Hello" && plain.source === "zh", JSON.stringify(plain));
const fenced = parseChatReply('```json\n{"source":"zh","translations":["a","b"]}\n```', 2);
check("reads one fenced in markdown", fenced.texts.join() === "a,b", JSON.stringify(fenced));
const thought = parseChatReply('<think>The user wants {json}.</think>\n{"translations":["x"]}', 1);
check("skips a reasoning block", thought.texts[0] === "x" && thought.source === null, JSON.stringify(thought));
let threw = null;
try {
  parseChatReply('{"translations":["only one"]}', 2);
} catch (error) {
  threw = error;
}
check("refuses a reply with the wrong count", /JSON asked for/.test(threw?.message), threw?.message);

console.log("\nthe request");
reply = (body) => chat(JSON.stringify({ source: "zh", translations: JSON.parse(body.messages[1].content).map((t) => t.replace("你好", "Hello")) }));
const tagged = "<b0>你好</b0>，世界";
const first = await translate([tagged, "你好"], "en", ["custom:llm", "google"]);
const sent = requests[0];
check("served by the custom provider", first.provider === "custom:llm", first.provider);
check("translations come back in order", first.texts[0] === "<b0>Hello</b0>，世界" && first.texts[1] === "Hello",
  JSON.stringify(first.texts));
check("the detected language is reported per text", first.detected.join() === "zh,zh", JSON.stringify(first.detected));
check("posted to the chat completions endpoint", sent.url === "https://llm.example/v1/chat/completions", sent.url);
check("with the key as a bearer token", sent.headers.authorization === "Bearer sk-test", JSON.stringify(sent.headers));
check("the model, temperature and max tokens", sent.body.model === "test-model" && sent.body.temperature === 0.2 &&
  sent.body.max_tokens === 512, JSON.stringify(sent.body));
check("and the extra parameters", sent.body.top_p === 0.9, JSON.stringify(sent.body));
check("the texts as a JSON array", JSON.parse(sent.body.messages[1].content)[0] === tagged);
check("the prompt names the target language", /English \(en\)/.test(sent.body.messages[0].content),
  sent.body.messages[0].content);

console.log("\na provider with no key and nothing optional set");
requests.length = 0;
reply = '{"source":"zh","translations":["Hi"]}';
await translate(["你好"], "fr", ["custom:local"]);
const bare = requests[0];
check("sends no authorization header", !("authorization" in bare.headers), JSON.stringify(bare.headers));
check("and leaves temperature and max tokens to the model",
  !("temperature" in bare.body) && !("max_tokens" in bare.body), JSON.stringify(bare.body));

console.log("\nfailures fall through to the next provider");
reply = new Response(JSON.stringify({ error: { message: "Incorrect API key provided" } }), { status: 401 });
const refused = await translate(["你好"], "en", ["custom:llm", "google"]);
check("google served it", refused.provider === "google", refused.provider);
check("the API's own message is kept", /HTTP 401: Incorrect API key/.test(refused.failed?.[0]?.reason),
  JSON.stringify(refused.failed));

reply = "Sure! Here is the translation: Hello";
const chatty = await translate(["你好"], "en", ["custom:llm", "google"]);
check("a reply that is not JSON fails over too", chatty.provider === "google", chatty.provider);

reply = '{"source":"zh","translations":["Hello"]}';
const lost = await translate(["<b0>你好</b0>"], "en", ["custom:llm", "google"]);
check("a reply that drops a marker gives way to one that keeps it", lost.provider === "google", lost.provider);

console.log("\nids");
check("a custom id survives the settings clean-up",
  usableProviders(["custom:llm", "tencent"]).join() === "custom:llm,alibaba");
const unknown = await translate(["你好"], "en", ["custom:gone"]);
check("an id with no provider behind it falls back to the built-in list", unknown.provider === "google",
  unknown.provider);

console.log(failures ? `\n${failures} failed` : "\nall passed");
process.exit(failures ? 1 : 0);
