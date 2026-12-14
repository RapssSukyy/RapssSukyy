'use strict';

const form = document.getElementById('date-form');
const result = document.getElementById('result');
const millisecondsPerDay = 24 * 60 * 60 * 1000;

function formatDays(days) {
  return days + (days === 1 ? ' day' : ' days');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const dates = ['date1', 'date2', 'date3', 'date4'].map((id) => form.elements[id].valueAsNumber);
  if (dates.some((date) => !Number.isFinite(date))) {
    result.textContent = 'Enter all four valid dates.';
    result.classList.add('error');
    return;
  }
  result.classList.remove('error');
  result.textContent = 'Pair 1: ' + formatDays(Math.abs(dates[1] - dates[0]) / millisecondsPerDay) +
    '\nPair 2: ' + formatDays(Math.abs(dates[3] - dates[2]) / millisecondsPerDay);
});
