import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Stock must be a whole number.',
      },
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      validate: {
        validator(value) {
          try {
            return ['http:', 'https:'].includes(new URL(value).protocol);
          } catch {
            return false;
          }
        },
        message: 'Image URL must use HTTP or HTTPS.',
      },
    },
  },
  { timestamps: true, versionKey: false },
);

productSchema.pre('validate', function assignSku() {
  if (!this.sku) {
    this.sku = `SKU-${this._id.toString().slice(-8).toUpperCase()}`;
  }
});

productSchema.index({ name: 'text', sku: 'text', category: 1 });
productSchema.index({ category: 1, price: 1 });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
