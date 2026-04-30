import { HmacSHA256 } from 'crypto-js'

export const getHash = str => {
  const secret = 'my792egressIveBoxfish'
  try {
    const hash = HmacSHA256(str, secret).toString()
    // console.log("HASH. String to hash", str);
    // console.log(hash);
    return hash
  } catch (error) {
    console.error('Error with HmacSHA256', error.message)
  }
}
