import mongoose from 'mongoose';
import { GENDER, ROLES } from './user.constants.js';
import { orgDb } from '../../database/connection.js';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';

export const userSchema = new mongoose.Schema({

    firstName: {
        type: String,
        required: true,
    },

    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: true,
    },

    lastName: {
        type: String,
        required: true,
    },

    email: {
        type: String,
        required: true,
        unique: true,
    },

    gender: {
        type: String,
        enum: Object.values(GENDER),
        required: true,
    },

    role: {
        type: String,
        required: true,
        enum: Object.values(ROLES),
    },

    EID: {
        type: String,
        required: true,
        unique: true,
    },

    password_hash: {
        type: String,
        required: true,
    },

    createdAt: {
        type: Date,
        default: Date.now,
    },

    img: {
        type: String,
        default: "",
    }
})

userSchema.virtual('fullName').get(function () {
    return `${this.firstName} ${this.lastName}`;
});

userSchema.pre('save', function (next) {
    if (!this.isModified('firstName') && !this.isModified('lastName')) {
        return next();
    }
    this.fullName = `${this.firstName} ${this.lastName}`;
    next();
});

userSchema.set('toJSON', {
    virtuals: true
});


userSchema.plugin(mongooseAggregatePaginate);

const User = orgDb.model('User', userSchema);
export default User;