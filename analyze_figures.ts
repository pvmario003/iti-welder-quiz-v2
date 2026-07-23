import * as fs from 'fs';

const questions = JSON.parse(fs.readFileSync('./src/data/welder_questions.json', 'utf8'));

const withFigures = questions.filter((q: any) => q.hasFigure === true || q.hasFigure === 'true' || q.figureUrl || q.figureFileName);
console.log(`Total questions with figures: ${withFigures.length}`);

for (let i = 0; i < Math.min(5, withFigures.length); i++) {
  console.log(`--- Index ${i} ---`);
  console.log(JSON.stringify(withFigures[i], null, 2));
}


