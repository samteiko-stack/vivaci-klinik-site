import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parseHTML } from 'linkedom';

const source = readFileSync(new URL('../public/js/vivaci-quiz.js', import.meta.url), 'utf8');
function fixture(locale: 'sv' | 'en') {
  const { document, window: dom } = parseHTML('<html><body></body></html>');
  const window = { Event: dom.Event, matchMedia: () => ({ matches: true }), requestAnimationFrame: () => 0 };
  const script = source.replace('window.VivaciQuiz = {', 'window.quizTest = { state, ensureRoot, renderResults, renderQuestion }; window.VivaciQuiz = {');
  vm.runInNewContext(script, { document, window, clearTimeout, setTimeout });
  const quiz = (window as unknown as {quizTest: Record<string, any>}).quizTest;
  quiz.state.config = JSON.parse(readFileSync(new URL(`../public/content/quiz/locales/${locale}.json`, import.meta.url), 'utf8'));
  quiz.ensureRoot();
  return { document, window, quiz };
}

test('the recommendation restart button resets the actual rendered quiz in both languages', () => {
  for (const locale of ['sv', 'en'] as const) {
    const { document, window, quiz } = fixture(locale);
    quiz.state.phase = 'results';
    quiz.state.answers = { main_goal: 'skin', skin_concerns: ['acne'] };
    quiz.renderResults();
    const restart = document.querySelector('[data-quiz-restart]');
    assert.ok(restart, 'results must expose the restart button to its click handler');
    restart.dispatchEvent(new window.Event('click'));
    assert.equal(quiz.state.phase, 'intro');
    assert.equal(Object.keys(quiz.state.answers).length, 0);
    assert.ok(document.querySelector('[data-quiz-start]'));
  }
});

test('a selected branch answer labels the next action correctly when it reveals another question', () => {
  const { document, window, quiz } = fixture('sv');
  quiz.state.phase = 'questions';
  quiz.state.stepIndex = 1;
  quiz.state.answers = { main_goal: 'skin' };
  quiz.renderQuestion();
  const acne = document.querySelector<HTMLInputElement>('input[value="acne"]')!;
  acne.checked = true;
  acne.dispatchEvent(new window.Event('change'));
  assert.equal(document.querySelector('[data-quiz-next]')?.textContent?.trim(), 'Nästa');
});
