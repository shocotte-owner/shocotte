import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

installEditorDom();

/**
 * TipTap が参照する DOM を用意する
 */
function installEditorDom(): void {
  const { window } = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    pretendToBeVisual: true,
  });
  assignGlobal('window', window);
  assignGlobal('document', window.document);
  assignGlobal('Node', window.Node);
  assignGlobal('DOMParser', window.DOMParser);
  assignGlobal('HTMLElement', window.HTMLElement);
  assignGlobal('navigator', window.navigator);
  assignGlobal('MutationObserver', window.MutationObserver);
  assignGlobal('getSelection', () => window.document.getSelection());
  assignGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(callback, 16),
  );
}

/**
 * テストランナーが固定した global も上書きする
 */
function assignGlobal(name: string, value: unknown): void {
  Object.defineProperty(globalThis, name, {
    value,
    configurable: true,
    writable: true,
  });
}

/**
 * ブラウザが body で包んだクリップボード HTML を空のエディタへ貼る
 */
function pasteClipboardHtml(html: string, plain: string): string {
  const element = document.createElement('div');
  document.body.appendChild(element);
  const editor = new Editor({
    element,
    extensions: [StarterKit.configure({ link: false })],
    content: '<p></p>',
  });
  editor.commands.focus('end');
  const values = new Map<string, string>([
    ['text/html', html],
    ['text/plain', plain],
  ]);
  const event = new window.Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', {
    value: {
      getData: (type: string) => values.get(type) ?? '',
      setData: (type: string, value: string) => {
        values.set(type, value);
      },
      clearData: () => {
        values.clear();
      },
    },
  });
  editor.view.dom.dispatchEvent(event);
  const pasted = editor.getHTML();
  editor.destroy();
  element.remove();

  return pasted;
}

describe('rich text paste', () => {
  /**
   * コピーした段落の前後と間の改行を空段落にしない
   */
  it('keeps copied paragraphs without blank lines from clipboard whitespace', () => {
    const html = `<html>
<body>
<!--StartFragment-->
<p data-pm-slice="0 0 []">一行目</p>
<p>二行目</p>
<p>三行目</p>
<!--EndFragment-->
</body>
</html>`;

    assert.equal(
      pasteClipboardHtml(html, '一行目\n\n二行目\n\n三行目'),
      '<p>一行目</p><p>二行目</p><p>三行目</p>',
    );
  });

  /**
   * 途中まで選択した文字の前後に空段落を足さない
   */
  it('does not wrap a partial selection in empty paragraphs', () => {
    const html = `<html>
<body>
<!--StartFragment--><p data-pm-slice="1 1 []">template</p><!--EndFragment-->
</body>
</html>`;

    assert.equal(pasteClipboardHtml(html, 'template'), '<p>template</p>');
  });
});
