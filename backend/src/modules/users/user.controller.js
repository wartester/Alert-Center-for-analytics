import { HTTP_STATUS } from "../auth/auth.constants.js";
import User from "./user.schema.js";
import userService from "./user.service.js";
import { getUserPaginationValidator, validateUserEID } from "./user.validators.js";

class UserController {

    async getProfile(req, res) {

        const EID = req.user.EID;
        const userData = await userService.getProfile(EID);

        return {
            status: HTTP_STATUS.OK,
            data: userData
        }

    }

    async getUserById(req, res) {
        const id = req.params;
        const user = userService.getUserById(id);
        if (!user) return {
            status: HTTP_STATUS.BAD_REQUEST,
            data: {
                msg: "user not found"
            }
        }
        return {
            status: HTTP_STATUS.OK,
            data: user
        }
    }

    async getAllUsers(req, res) {
        const page = req.params.page ? req.params.page : 1;
        const departmentIds = req.params.departmentIds;
        const limit = req.params.limit ? req.params.limit : 6;
        getUserPaginationValidator.parse(page, departmentIds, limit);
        const users = userService.getPaginate(page, departmentIds, limit)

    }

    async getUserIds(req, res) {

        if (!req.body) req.body = {};

        const {
            name = "",
            departmentIds = [],
            page = 1,
            limit = 6
        } = req.body;

        await getUserPaginationValidator.parseAsync({
            name,
            departmentIds,
            page,
            limit
        })


        if (name && name !== "")
            return await User.aggregatePaginate(
                User.aggregate([
                    {
                        $search: {
                            index: 'user',
                            compound: {
                                should: [
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'firstName',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    },
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'lastName',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    },
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'email',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    }
                                ]
                            }
                        }
                    },
                    {
                        $match: {
                            ...(departmentIds && departmentIds.length > 0 && { departmentId: { $in: departmentIds } }),
                        }
                    },
                    {
                        $project: {
                            img: 1,
                            firstName: 1,
                            lastName: 1,
                            EID: 1,
                        }
                    }
                ]), {
                page,
                limit
            }
            )
        return await User.aggregatePaginate(
            User.aggregate([
                {
                    $match: {
                        ...(departmentIds && departmentIds.length > 0 && { departmentId: { $in: departmentIds } }),
                    }
                },

                {
                    $project: {
                        img: 1,
                        firstName: 1,
                        lastName: 1,
                        EID: 1,
                    }
                }
            ]), {
            page,
            limit
        }
        )
    }


    async getUsers(req, res) {

        if (!req.body) req.body = {};

        const {
            name = "",
            departmentIds = [],
            page = 1,
            limit = 6
        } = req.body;

        await getUserPaginationValidator.parseAsync({
            name,
            departmentIds,
            page,
            limit
        })


        if (name && name !== "")
            return await User.aggregatePaginate(
                User.aggregate([
                    {
                        $search: {
                            index: 'user',
                            compound: {
                                should: [
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'firstName',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    },
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'lastName',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    },
                                    {
                                        autocomplete: {
                                            query: name,
                                            path: 'email',
                                            fuzzy: { maxEdits: 2 }
                                        }
                                    }
                                ]
                            }
                        }
                    },
                    {
                        $match: {
                            ...(departmentIds && departmentIds.length > 0 && { departmentId: { $in: departmentIds } }),
                        }
                    },
                    {
                        $project: {
                            password_hash: 0
                        }
                    }
                ]), {
                page,
                limit
            }
            )
        return await User.aggregatePaginate(
            User.aggregate([
                {
                    $match: {
                        ...(departmentIds && departmentIds.length > 0 && { departmentId: { $in: departmentIds } }),
                    }
                },

                {
                    $project: {
                        password_hash: 0
                    }
                }
            ]), {
            page,
            limit
        }
        )
    }

    async getUserbyEID(req, res) {
        const EID = req.params.EID
        if (!EID || typeof (EID) !== 'string' || !validateUserEID(EID)) throw new Error("user not found");
        const user = await userService.getUserByEIDwithOutPassword(EID);
        return {
            status: HTTP_STATUS.OK,
            data: user
        }
    }


}

export default new UserController();