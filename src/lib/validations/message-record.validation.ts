import Joi from 'joi';
import { MessageRecord } from '../../services/sync.types';

export const messageSchema = Joi.object({
    id: Joi.string()
        .pattern(/^[1-9]\d*$/)
        .required(),

    conv_id: Joi.string()
        .pattern(/^[1-9]\d*$/)
        .required(),

    direction: Joi.string()
        .valid('from')
        .required(),

    text: Joi.string()
        .allow('')
        .required(),

    local_id: Joi.string()
        .alphanum()
        .length(16)
        .required(),

    media: Joi.string()
        .pattern(/^\/wp-content\/uploads\//)
        .optional(),

    timestamp: Joi.number()
        .integer()
        .required(),
});

/**
 * Returns true if `value` conforms to the `messageSchema`, false otherwise.
 */
export function isMessageRecord(value: unknown): value is MessageRecord {
    const { error } = messageSchema.validate(value);
    return error == null;
}