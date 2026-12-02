export type StoredFile = {
  url: string;
  path: string;
  size: number;
  w?: number;
  h?: number;
};

export type ProductImage = {
  full: StoredFile;
  thumb: StoredFile;
};

export type ProductVideo = StoredFile & {
  poster: StoredFile | null;
  duration: number;
};

export type ProductData = {
  name: string;
  category: string;
  description: string;
  price: number | null;
  portions: string;
  images: ProductImage[];
  video: ProductVideo | null;
  visible: boolean;
  featured: boolean;
  deleted: boolean;
  deletedAt: number | null;
  order: number;
  createdAt: number;
  updatedAt: number;
};

export type Product = ProductData & { id: string };

export function sortProducts(list: Product[]) {
  return [...list].sort((a, b) => b.order - a.order);
}

export function productFiles(p: Pick<ProductData, "images" | "video">): StoredFile[] {
  const files: StoredFile[] = [];
  p.images.forEach((i) => files.push(i.full, i.thumb));
  if (p.video) {
    files.push(p.video);
    if (p.video.poster) files.push(p.video.poster);
  }
  return files;
}
