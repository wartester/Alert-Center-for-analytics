import mongoose from "mongoose";
import { orgDb } from "../../database/connection.js";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        minlength: [3, 'Department name must be at least 3 characters long'],
        maxlength: [100, 'Department name cannot exceed 100 characters']
    },
    location: {
        type: String,
        required: true,
        minlength: [3, 'Location name must be at least 3 characters long'],
        maxlength: [100, 'Location name cannot exceed 100 characters']
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});


departmentSchema.pre('save', function (next) {
    this.updatedAt = new Date();
    next();
});

departmentSchema.plugin(mongooseAggregatePaginate);

const Department = orgDb.model('Department', departmentSchema);

export default Department;