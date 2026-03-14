import assert from "node:assert";
import { describe, it } from "node:test";
import { TUI } from "../src/tui.js";
import { VirtualTerminal } from "./virtual-terminal.js";

describe("terminal focus tracking", () => {
	it("isTerminalFocused() returns true by default", () => {
		const terminal = new VirtualTerminal(40, 10);
		const tui = new TUI(terminal);
		tui.start();

		assert.strictEqual(tui.isTerminalFocused(), true);

		tui.stop();
	});

	it("isTerminalFocused() updates when focus changes", async () => {
		const terminal = new VirtualTerminal(40, 10);
		const tui = new TUI(terminal);
		tui.start();
		await terminal.flush();

		terminal.simulateFocus(false);
		assert.strictEqual(tui.isTerminalFocused(), false);

		terminal.simulateFocus(true);
		assert.strictEqual(tui.isTerminalFocused(), true);

		tui.stop();
	});

	it("addFocusListener notifies on focus change and unsubscribes cleanly", async () => {
		const terminal = new VirtualTerminal(40, 10);
		const tui = new TUI(terminal);
		const events: boolean[] = [];

		const unsubscribe = tui.addFocusListener((focused) => {
			events.push(focused);
		});

		tui.start();
		await terminal.flush();

		terminal.simulateFocus(false);
		terminal.simulateFocus(true);

		assert.deepStrictEqual(events, [false, true]);

		unsubscribe();
		terminal.simulateFocus(false);

		// No new event after unsubscribe
		assert.deepStrictEqual(events, [false, true]);

		tui.stop();
	});
});
