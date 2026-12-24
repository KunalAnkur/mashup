const pageType = {
  signup: "/signup",
  login: "/login",
};

/**
 * Our space (the couples area). Off unless NEXT_PUBLIC_OUR_SPACE_ENABLED is "true". Next.js
 * bakes NEXT_PUBLIC_ values in at build time, so turning it on or off needs a new build.
 * guardian has its own switch (OUR_SPACE_ENABLED); both must be on for the feature to work.
 */
const ourSpaceEnabled = process.env.NEXT_PUBLIC_OUR_SPACE_ENABLED === "true";

export { pageType, ourSpaceEnabled };
