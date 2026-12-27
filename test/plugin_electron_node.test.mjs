import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'

// GUIを開かずにメインプロセスの命令を呼び出す
const electron = `
    export const app = {}, BrowserWindow = {}, Menu = {}, MenuItem = {}, ipcMain = {}, shell = {}
    export const dialog = {
        showOpenDialog: async (win, opts) => ({win, opts}),
        showSaveDialog: async (win, opts) => ({win, opts, save: true})
    }
    export const screen = { getPrimaryDisplay: () => ({id: 123}) }
`
const hooks = registerHooks({
    resolve (name, context, nextResolve) {
        if (name === 'electron' || name === 'shell-quote') {
            const source = name === 'electron' ? electron : 'export const quote = () => {}'
            return {url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true}
        }
        return nextResolve(name, context)
    }
})
const { default: plugin } = await import('../src/plugin_electron_node.mjs')
hooks.deregister()

test('ファイル選択でpropertiesの省略を許可する', async () => {
    const win = {}
    const result = await plugin.ファイル選択.fn(win, {title: '開く'})
    assert.deepEqual(result, {win, opts: {title: '開く', properties: ['openFile']}})
})

test('フォルダ選択で呼び出し元のpropertiesを変更しない', async () => {
    const opts = {properties: ['multiSelections']}
    const result = await plugin.フォルダ選択.fn({}, opts)
    assert.deepEqual(result.opts.properties, ['multiSelections', 'openDirectory'])
    assert.deepEqual(opts.properties, ['multiSelections'])
})

test('保存ファイル選択で保存ダイアログを呼び出す', async () => {
    const win = {}
    const opts = {title: '保存'}
    assert.deepEqual(await plugin.保存ファイル選択.fn(win, opts), {win, opts, save: true})
})

test('主モニター取得でscreenのAPIを呼び出す', () => {
    assert.deepEqual(plugin.主モニター取得.fn(), {id: 123})
})
