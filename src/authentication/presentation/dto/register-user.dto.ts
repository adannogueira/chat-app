import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const registerInputSchema = z
  .object({
    username: z
      .string({ message: 'username should be an string' })
      .min(3, 'username should be at least 3 characters')
      .nonempty({ message: 'username should be informed' })
      .describe('Unique username for a new account'),
    password: z
      .string({ message: 'password should be an string' })
      .min(6, 'password should be at least 6 characters long')
      .describe('Strong password containing at least 6 characters'),
    passwordConfirmation: z
      .string({ message: 'passwordConfirmation should be an string' })
      .min(6, 'passwordConfirmation should be at least 6 characters long')
      .describe('Confirmation of the password'),
  })
  .strict();

export const registerOutputSchema = z.object({
  id: z.uuid().describe("The user's identification"),
  username: z.string().describe("The user's username"),
});

export class RegisterInputDto extends createZodDto(registerInputSchema) {}
export class RegisterOutputDto extends createZodDto(registerOutputSchema) {}
