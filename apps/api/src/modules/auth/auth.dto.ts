import type { User } from "@prisma/client";
import type { UserDto } from "@interview-simulator/shared";

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString()
  };
}
