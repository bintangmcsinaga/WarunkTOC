export type StockStatus = 'available' | 'low_stock' | 'out_of_stock';

export function computeStockStatus(stock: number, lowStockThreshold: number): StockStatus {
  if (stock <= 0) return 'out_of_stock';
  if (stock <= lowStockThreshold) return 'low_stock';
  return 'available';
}

export function getStockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'out_of_stock':
      return 'Habis';
    case 'low_stock':
      return 'Stok Terbatas';
    case 'available':
      return 'Tersedia';
  }
}
