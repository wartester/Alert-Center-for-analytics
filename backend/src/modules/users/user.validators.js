import { z } from 'zod';
import { validateDepartmentIds } from '../tasks/task.validator.js';
import User from './user.schema.js';

export const getUserPaginationValidator = z.object({
    name: z.string().optional(),
    page: z.number().int().positive(),
    departmentIds: z.array(z.string()).refine(validateDepartmentIds, {
        message: 'Department not found',
    }).optional(),
    limit: z.number().int().positive()
})

export const validateUserEID = async (EID) => {
    const user = User.findOne({ EID });
    return (user ? true : false);
}