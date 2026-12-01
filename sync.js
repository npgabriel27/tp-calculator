// Sincronização com a planilha db-tp-calculator via Apps Script publicado como Web App.
// POST com Content-Type text/plain evita o preflight de CORS, que o Apps Script não aceita.
//
// A URL é fixa e pública (o repositório e o site são públicos). O script só
// acessa a db-tp-calculator; o histórico de versões do Sheets desfaz estragos.

import { state, confirmarEnvio, marcarSync, substituirDados, enfileirarTudo, marcarPlanilha } from './store.js';

const URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbwbj4ffh9IBwCoY6iw5WcDmMND8j5tFAfqN-kYp_WR1jFxEHv3jrt5aMXyJgZahFf4S/exec';
export const PLANILHA_ID = '1YbLfYzwG__f1ZC3-pOvH0C9A2qzf9di8ORy-pdU0AYk';
export const PLANILHA_URL = `https://docs.google.com/spreadsheets/d/${PLANILHA_ID}/edit`;

let emAndamento = null;
let timer = null;
export let ultimoErro = null;

const ouvintes = new Set();
export function onStatus(fn) { ouvintes.add(fn); }
const avisar = () => ouvintes.forEach((fn) => fn());

export const configurado = () => Boolean(URL_SCRIPT);
export const sincronizando = () => Boolean(emAndamento);
// Ainda não fez a primeira sincronização com esta planilha (instalação nova,
// dados apagados pelo iOS ou aparelho que usava outra planilha).
export const primeiraPendente = () => state.planilha !== PLANILHA_ID;

async function chamar(payload) {
  const res = await fetch(URL_SCRIPT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error('Resposta inválida do script.');
  }
  if (!data.ok) throw new Error(data.error || 'Erro no script');
  return data;
}

async function enviarFila() {
  const ops = state.fila.slice();
  if (!ops.length) return;
  await chamar({ action: 'push', ops: ops.map(({ aba, op, item }) => ({ aba, op, item })) });
  confirmarEnvio(ops.map((o) => o.seq));
}

const vazia = (d) => !d.marcas.length && !d.produtos.length && !d.registros.length;

// Junta o aparelho com a planilha:
// - planilha vazia: envia tudo o que está no aparelho;
// - aparelho sem anotações (instalação nova): baixa tudo da planilha;
// - os dois com dados: envia tudo (IDs não duplicam) e baixa a união.
async function primeiraSync() {
  await enviarFila();
  let dados = await chamar({ action: 'pull' });
  if (vazia(dados)) {
    enfileirarTudo();
    await enviarFila();
  } else {
    if (state.registros.length) {
      enfileirarTudo();
      await enviarFila();
      dados = await chamar({ action: 'pull' });
    }
    substituirDados(dados);
  }
  marcarPlanilha(PLANILHA_ID);
}

export function agendar(ms = 1500) {
  if (!configurado() || !(state.fila.length || primeiraPendente())) return;
  clearTimeout(timer);
  timer = setTimeout(() => sincronizar().catch(() => {}), ms);
}

export function sincronizar() {
  if (!configurado()) return Promise.reject(new Error('Sincronização ainda não configurada no app.'));
  if (!navigator.onLine) return Promise.reject(new Error('Sem conexão.'));
  if (emAndamento) return emAndamento;
  emAndamento = (async () => {
    if (primeiraPendente()) await primeiraSync();
    else await enviarFila();
    ultimoErro = null;
    marcarSync();
  })()
    .catch((e) => {
      ultimoErro = e.message || String(e);
      throw e;
    })
    .finally(() => {
      emAndamento = null;
      avisar();
      // alterações feitas durante o envio
      if (!ultimoErro) agendar();
    });
  avisar();
  return emAndamento;
}

export async function restaurar() {
  if (!configurado()) throw new Error('Sincronização ainda não configurada no app.');
  await sincronizar();
  const dados = await chamar({ action: 'pull' });
  substituirDados(dados);
  ultimoErro = null;
  marcarSync();
}
