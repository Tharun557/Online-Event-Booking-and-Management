import bcrypt from "bcryptjs";

async function generateHash() {
  const password = "admin123"; // change this to any password you want
  const hashedPassword = await bcrypt.hash(password, 10);
  console.log("Hashed password:", hashedPassword);
}

generateHash();