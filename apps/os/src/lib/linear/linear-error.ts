/** A failed Linear API request. The message never contains the client secret or token. */
export class LinearError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LinearError'
  }
}
