export class TimeoutError extends Error {
  constructor(message = "This took too long to respond.") {
    super(message);
    this.name = "TimeoutError";
  }
}

// 15 seconds is a common threshold for "stop waiting and tell the person
// something's wrong" in web apps - long enough that it won't misfire on a
// slow mobile connection, short enough that nobody stares at a blank
// screen for a minute wondering if the app is broken.
export const RESPONSE_TTL_MS = 15_000;

// Races a promise against a timer so a hung request (database
// unreachable, network gone entirely) can't leave a page loading
// forever. Throwing TimeoutError here lets the nearest error.tsx
// boundary show the branded "something went wrong, check your
// connection" page instead.
export function withTimeout<T>(promise: PromiseLike<T>, ms: number = RESPONSE_TTL_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError()), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}
