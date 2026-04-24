import { Strategy as LocalStrategy } from "passport-local";
import userService from "../../users/user.service.js";
import authService from "../auth.service.js";


const localStrategy = new LocalStrategy(
  {
    usernameField: "EID",
    passwordField: "password",
  },
  async (EID, password, done) => {
    try {
      const user = await userService.getUserByEID(EID);

      if (!user) {
        throw new Error("User not found");
      }
      const isValidUser = await authService.validateUser(EID, password);
      if (!isValidUser) {
        throw new Error("Invalid credentials");
      }
      const sessionUser = {
        EID: user.get("EID"),
        role: user.get("role"),
      };

      done(null, sessionUser);
    } catch (err) {
      done(err, false);
    }
  }
);

export default localStrategy;