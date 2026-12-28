const task = document.querySelector('#task');
const list = document.querySelector('.call-guide ol');
const download = document.querySelector('.call-guide button');
const questions = {
  other: [...list.children].map(item => item.textContent),
  email: [
    'What kind of email do you answer most often?',
    'How many arrive each week, and how long does a reply take?',
    'Which replies should someone review before sending?',
  ],
  entry: [
    'Where does the information start, and where does it need to go?',
    'How often do you copy it, and how long does that take?',
    'What should someone check if the details don’t match?',
  ],
  follow: [
    'What are you waiting for, and who follows up?',
    'How often do you need a reminder, and how long do you spend chasing it?',
    'When should someone pick up the phone instead?',
  ],
};

function showQuestions() {
  list.replaceChildren(...questions[task.value].map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}
task.addEventListener('change', showQuestions);
window.addEventListener('pageshow', showQuestions);
download.hidden = false;
download.addEventListener('click', () => {
  const lines = ['Delaro Systems — First conversation', task.selectedOptions[0].text, ...questions[task.value]];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' }));
  link.download = 'Delaro-first-conversation.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
