export const schemaOptions: any = {
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      (ret as any).id = String(ret._id);
      delete ret._id;
      return ret;
    },
  },
};

export const embeddedOptions: any = {
  _id: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      (ret as any).id = String(ret._id);
      delete ret._id;
      return ret;
    },
  },
};
