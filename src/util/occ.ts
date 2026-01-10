import assert from 'node:assert';
import { Schema } from 'mongoose';

/**
 * Implement optimistic concurrency control using a schema's version key.
 *
 * @param {mongoose.Schema} schema - A Mongoose schema to be plugged into.
 */
export function versionOCCPlugin(schema: Schema) {
  // Get version key name
  const versionKey: any = schema.get('versionKey');
  assert(versionKey, 'document schema must have a version key');

  // Add pre-save hook to check version
  schema.pre('save', function () {
    // Condition the save on the versions matching
    this.$where = {
      ...this.$where,
      [versionKey]: this.get(versionKey),
    };

    // Increment the version atomically
    this.increment();
  });
}
