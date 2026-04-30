import { customAlphabet } from 'nanoid'

export const getId = () => {
  const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstucwxyz', 10)
  return nanoid().toUpperCase()
}
