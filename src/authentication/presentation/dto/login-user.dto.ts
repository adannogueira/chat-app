import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const loginInputSchema = z
  .object({
    username: z
      .string({ message: 'username should be an string' })
      .nonempty({ message: 'username should be informed' })
      .describe("User's registered username"),
    password: z.string({ message: 'password should be an string' }).describe('Previously registered password'),
  })
  .strict();

const loginOutputSchema = z.object({
  id: z.uuid().describe("The user's identification"),
  username: z.string().describe("The user's username"),
  token: z.jwt().describe("The user's authorization token"),
});

export class LoginInputDto extends createZodDto(loginInputSchema) {}
export class LoginOutputDto extends createZodDto(loginOutputSchema) {}
