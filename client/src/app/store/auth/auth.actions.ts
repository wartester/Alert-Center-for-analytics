import { User } from "../../core/models";

export class LoginUser {
    static readonly type = '[Auth] Login User';
    constructor(
      public EID: string,
      public password: string,
    ) {}
  }
  
  export class LogoutUser {
    static readonly type = '[Auth] Logout User';
  }
  
  export class SetUser {
    static readonly type = '[Auth] Set User';
    constructor(public payload: User) {}
  }
  
  export class ClearUser {
    static readonly type = '[Auth] Clear User';
  }