import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AuthStorage } from "../src/core/auth-storage.js";
import { discoverAndLoadExtensions } from "../src/core/extensions/loader.js";
import { ExtensionRunner } from "../src/core/extensions/runner.js";
import { ModelRegistry } from "../src/core/model-registry.js";
import { SessionManager } from "../src/core/session-manager.js";

describe("terminal_focus event", () => {
	let tempDir: string;
	let extensionsDir: string;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-terminal-focus-test-"));
		extensionsDir = path.join(tempDir, "extensions");
		fs.mkdirSync(extensionsDir);
		delete (globalThis as { testVar?: unknown }).testVar;
	});

	afterEach(() => fs.rmSync(tempDir, { recursive: true, force: true }));

	async function createRunner(...extensions: string[]) {
		fs.rmSync(extensionsDir, { recursive: true, force: true });
		fs.mkdirSync(extensionsDir);
		for (let i = 0; i < extensions.length; i++) {
			fs.writeFileSync(path.join(extensionsDir, `e${i}.ts`), extensions[i]);
		}
		const result = await discoverAndLoadExtensions([], tempDir, tempDir);
		const sm = SessionManager.inMemory();
		const mr = new ModelRegistry(AuthStorage.create(path.join(tempDir, "auth.json")));
		return new ExtensionRunner(result.extensions, result.runtime, tempDir, sm, mr);
	}

	it("emits terminal_focus event to registered handlers", async () => {
		const runner = await createRunner(`
export default function(pi) {
  pi.on("terminal_focus", (event) => {
    globalThis.testVar = event.focused;
  });
}
`);

		await runner.emit({ type: "terminal_focus", focused: false });
		expect((globalThis as { testVar?: unknown }).testVar).toBe(false);

		await runner.emit({ type: "terminal_focus", focused: true });
		expect((globalThis as { testVar?: unknown }).testVar).toBe(true);
	});

	it("hasHandlers returns false when no terminal_focus handler registered", async () => {
		const runner = await createRunner();
		expect(runner.hasHandlers("terminal_focus")).toBe(false);
	});

	it("hasHandlers returns true when terminal_focus handler registered", async () => {
		const runner = await createRunner(`
export default function(pi) {
  pi.on("terminal_focus", () => {});
}
`);
		expect(runner.hasHandlers("terminal_focus")).toBe(true);
	});
});
