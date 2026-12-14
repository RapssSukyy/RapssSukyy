'use strict';

const form = document.getElementById('calculator');
const result = document.getElementById('result');

function showResult(message, isError = false) {
  result.textContent = message;
  result.classList.toggle('error', isError);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const first = form.elements.number1.valueAsNumber;
  const second = form.elements.number2.valueAsNumber;
  const operation = event.submitter?.value || 'multiply';
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    showResult('Enter two valid numbers.', true);
    return;
  }
  if (operation === 'divide' && second === 0) {
    showResult('Cannot divide by zero.', true);
    return;
  }
  const answer = operation === 'divide' ? first / second : first * second;
  showResult(Number.isFinite(answer) ? String(answer) : 'Result is out of range.', !Number.isFinite(answer));
});
