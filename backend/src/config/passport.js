import passport from 'passport';
import localStrategy from '../modules/auth/strategies/local.strategy.js';
import User from '../modules/users/user.schema.js';

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser(async (user, done) => {
  try {
    const findUser = User.findOne({ EID: user.EID });
    if (!findUser) {
      throw new Error("User not found");
    } else {
      done(null, user);
    }
  } catch (err) {
    done(err, null);
  }
});

passport.use('local', localStrategy);

export default passport;
