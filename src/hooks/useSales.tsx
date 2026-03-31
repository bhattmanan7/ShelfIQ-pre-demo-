import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Local storage keys
const SALES_STORAGE_KEY = 'smart-inventory-sales';
const PRODUCTS_STORAGE_KEY = 'smart-inventory-products';

type ProductStock = {
  id: string;
  quantity: number;
  updated_at: string;
};

export type Sale = {
  id: string;
  product_id: string;
  quantity_sold: number;
  sale_price: number;
  cost_price: number;
  created_at: string;
};

// Helper functions for local storage
const getStoredSales = (): Sale[] => {
  try {
    const stored = localStorage.getItem(SALES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const setStoredSales = (sales: Sale[]) => {
  localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales));
};

const getStoredProducts = (): ProductStock[] => {
  try {
    const stored = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const setStoredProducts = (products: ProductStock[]) => {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
};

export function useSales() {
  const queryClient = useQueryClient();

  const salesQuery = useQuery({
    queryKey: ["sales"],
    queryFn: async () => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 100));
      return getStoredSales();
    },
  });

  const addSale = useMutation({
    mutationFn: async (sale: { product_id: string; quantity_sold: number; sale_price: number; cost_price: number; created_at?: string }) => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 200));

      const newSale: Sale = {
        id: Date.now().toString(),
        product_id: sale.product_id,
        quantity_sold: sale.quantity_sold,
        sale_price: sale.sale_price,
        cost_price: sale.cost_price,
        created_at: sale.created_at ?? new Date().toISOString(),
      };

      const currentSales = getStoredSales();
      const updatedSales = [...currentSales, newSale];
      setStoredSales(updatedSales);

      return newSale;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Sale recorded");
    },
    onError: (error: any) => toast.error(error.message),
  });

  const updateSale = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Sale> & { id: string }) => {
      await new Promise(resolve => setTimeout(resolve, 200));

      const currentSales = getStoredSales();
      const saleIndex = currentSales.findIndex((s) => s.id === id);
      if (saleIndex === -1) {
        throw new Error("Sale not found");
      }

      const originalSale = currentSales[saleIndex];
      const updatedSale: Sale = {
        ...originalSale,
        ...updates,
        created_at: updates.created_at ?? originalSale.created_at,
      };

      const quantityDiff = updatedSale.quantity_sold - originalSale.quantity_sold;
      if (quantityDiff !== 0) {
        const products = getStoredProducts();
        const productIndex = products.findIndex((p) => p.id === originalSale.product_id);
        if (productIndex === -1) {
          throw new Error("Associated product not found");
        }

        const updatedQuantity = products[productIndex].quantity - quantityDiff;
        if (updatedQuantity < 0) {
          throw new Error("Not enough stock to increase the sale quantity");
        }

        products[productIndex] = {
          ...products[productIndex],
          quantity: updatedQuantity,
          updated_at: new Date().toISOString(),
        };
        setStoredProducts(products);
      }

      currentSales[saleIndex] = updatedSale;
      setStoredSales(currentSales);

      return updatedSale;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Sale updated");
    },
    onError: (error: any) => toast.error(error.message),
  });

  const deleteSale = useMutation({
    mutationFn: async (id: string) => {
      await new Promise(resolve => setTimeout(resolve, 200));

      const currentSales = getStoredSales();
      const saleIndex = currentSales.findIndex((s) => s.id === id);
      if (saleIndex === -1) {
        throw new Error("Sale not found");
      }

      const [removedSale] = currentSales.splice(saleIndex, 1);
      setStoredSales(currentSales);

      const products = getStoredProducts();
      const productIndex = products.findIndex((p) => p.id === removedSale.product_id);
      if (productIndex !== -1) {
        products[productIndex] = {
          ...products[productIndex],
          quantity: products[productIndex].quantity + removedSale.quantity_sold,
          updated_at: new Date().toISOString(),
        };
        setStoredProducts(products);
      }

      return removedSale;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Sale deleted");
    },
    onError: (error: any) => toast.error(error.message),
  });

  return {
    sales: salesQuery.data ?? [],
    isLoading: salesQuery.isLoading,
    addSale,
    updateSale,
    deleteSale,
  };
}
