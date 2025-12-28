interface Color {
  red: number;
  blue: number;
  green: number;
}

const color: Color = {
  red: 20,
  blue: 10,
  green: 10,
};

function printColor(color: Color) {
  console.log(color);
}

printColor(color);

export default printColor;
