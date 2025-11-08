import { faker } from "@faker-js/faker/locale/pt_BR"
import { User } from "./user"
import { randomUUID } from "node:crypto"

describe('User', () => {
  it.each([
    ['null', null as unknown as string],
    ['empty', '']
  ])('Does not allow creation with %s username', (_, username) => {
    const password = faker.internet.password()

    const tryUserCreation = () => User.create(username, password)

    expect(tryUserCreation).toThrow()
  })

  it.each([
    ['null', null as unknown as string],
    ['empty', ''],
    ['small', '123']
  ])('Does not allow creation with %s password', (_, password) => {
    const username = faker.internet.username()

    const tryUserCreation = () => User.create(username, password)

    expect(tryUserCreation).toThrow()
  })

  it('Generates id and password hash upon creation', () => {
    const username = faker.internet.username()
    const password = faker.internet.password()
    
    const user = User.create(username, password)

    expect(user.username).toBe(username)
    expect(user.password).not.toBe(password)
    expect(user.id).toBeTruthy()
  })

  it('Recreates user from stored userdata', () => {
    const id = randomUUID()
    const username = faker.internet.username()
    const hash = faker.string.hexadecimal({ length: 32 })
    const lastSeenAt = new Date()

    const user = User.from(id, username, hash, lastSeenAt)

    expect(user.id).toBe(id)
    expect(user.password).toBe(hash)
    expect(user.username).toBe(username)
    expect(user.lastSeenAt).toEqual(lastSeenAt)
  })

  it('Compares plain password with stored hash', () => {
    const username = faker.internet.username()
    const password = faker.internet.password()
    const user = User.create(username, password)

    const comparedWithSame = user.comparePassword(password)
    const comparedWithOther = user.comparePassword('other')

    expect(comparedWithSame).toBe(true)
    expect(comparedWithOther).toBe(false)
  })
})