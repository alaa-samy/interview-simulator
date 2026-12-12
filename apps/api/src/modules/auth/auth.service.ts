import { compare, hash } from "bcryptjs";
import { Prisma } from "@prisma/client";
import type { LoginInput, RegisterInput, UserDto } from "@interview-simulator/shared";
import { prisma } from "../../platform/db/prisma.js";
import { AppError } from "../../platform/http/app-error.js";
import { toUserDto } from "./auth.dto.js";

const BCRYPT_ROUNDS = 12;

export async function registerUser(input: RegisterInput): Promise<UserDto> {
  const passwordHash = await hash(input.password, BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash }
    });
    return toUserDto(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "AUTH_EMAIL_TAKEN", "apiErrors.AUTH_EMAIL_TAKEN");
    }
    throw error;
  }
}

export async function verifyCredentials(input: LoginInput): Promise<UserDto> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await compare(input.password, user.passwordHash))) {
    throw new AppError(401, "AUTH_INVALID_CREDENTIALS", "apiErrors.AUTH_INVALID_CREDENTIALS");
  }
  return toUserDto(user);
}

export async function getUserById(id: string): Promise<UserDto | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  return user ? toUserDto(user) : null;
}
