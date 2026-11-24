// แบ่งการ์ดเป็นสองคอลัมน์ให้สูงใกล้กันที่สุด โดยไม่สลับลำดับ: k ใบแรกอยู่คอลัมน์ซ้าย ที่เหลืออยู่ขวา
// ใช้กับหน้าที่การ์ดสูงต่างกันมากตามข้อมูล (เช่น หน้าแรก) ถ้าจับคู่เป็นแถว การ์ดเตี้ยข้างการ์ดสูงจะทิ้งช่องว่างไว้ใต้การ์ดเตี้ย
// weights = ความสูงโดยประมาณของแต่ละใบ หน่วยอะไรก็ได้ที่เทียบกันได้ (ที่นี่ใช้ 1 = หนึ่งแถวราว 44px)
// คืนจำนวนใบของคอลัมน์ซ้าย อย่างน้อย 1 และเหลือให้คอลัมน์ขวาอย่างน้อย 1
export function splitColumns(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let best = 1;
  let bestDiff = Infinity;
  let left = 0;
  for (let k = 1; k < weights.length; k++) {
    left += weights[k - 1];
    const diff = Math.abs(total - 2 * left);
    // เท่ากัน ให้คอลัมน์ซ้ายมีมากกว่า (ซ้ายคือสิ่งที่อ่านก่อน)
    if (diff < bestDiff - 0.01) {
      best = k;
      bestDiff = diff;
    }
  }
  return best;
}
