/* Copyright © 2022 Seneca Project Contributors, MIT License. */

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import * as Fs from 'fs'
import * as Path from 'path'


const Seneca = require('seneca')
const SenecaMsgTest = require('seneca-msg-test')

import EvervaultProvider from '../src/evervault-provider'
import EvervaultProviderDoc from '../src/EvervaultProvider-doc'

// npm test runs this file compiled, from dist-test/test. The fixture files
// stay in test/.
const TEST_DIR = Path.join(__dirname, '..', '..', 'test')

const BasicMessages = require(Path.join(TEST_DIR, 'basic.messages.js'))


// Only run some tests locally (not on Github Actions).
let Config = undefined
if (Fs.existsSync(TEST_DIR + '/local-config.js')) {
  Config = require(Path.join(TEST_DIR, 'local-config'))
}

// The env plugin requires both keys. These tests only construct the SDK
// client, which makes no Evervault call, so placeholder values suffice
// when no real keys are set.
process.env.EVERVAULT_APP_ID ??= 'test-app-id'
process.env.EVERVAULT_API_KEY ??= 'test-api-key'


describe('evervault-provider', () => {

  test('happy', async () => {
    assert.notEqual(EvervaultProvider, undefined)
    assert.notEqual(EvervaultProviderDoc, undefined)

    const seneca = await makeSeneca()
    let sdk = seneca.export('EvervaultProvider/sdk')()
    assert.notEqual(sdk, undefined)

    assert.partialDeepStrictEqual(
      await seneca.post('sys:provider,provider:evervault,get:info'), {
        ok: true,
        name: 'evervault',
      })
  })


  test('messages', async () => {
    const seneca = await makeSeneca()
    await (SenecaMsgTest(seneca, BasicMessages)())
  })


})


async function makeSeneca() {
  const seneca = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity')
    .use('@seneca/env', {
      // debug: true,
      file: [TEST_DIR + '/local-env.js;?'],
      var: {
        $EVERVAULT_APP_ID: String,
        $EVERVAULT_API_KEY: String,
      }
    })
    .use('@seneca/provider', {
      provider: {
        evervault: {
          keys: {
            app_id: { value: '$EVERVAULT_APP_ID' },
            api_key: { value: '$EVERVAULT_API_KEY' },
          }
        }
      }
    })
    .use(EvervaultProvider)

  return seneca.ready()
}

