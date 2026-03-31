import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Local storage keys
const PRODUCTS_STORAGE_KEY = 'smart-inventory-products';

export type Product = {
  id: string;
  name: string;
  category: string | null;
  price: number;
  cost_price: number;
  quantity: number;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductInsert = {
  name: string;
  category?: string;
  price: number;
  cost_price: number;
  quantity: number;
  image_url?: string;
};

// Helper functions for local storage
const getStoredProducts = (): Product[] => {
  try {
    const stored = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    } else {
      // Initialize with sample data
      const sampleProducts: Product[] = [
        {
          id: "1",
          name: "Wireless Bluetooth Headphones",
          category: "Electronics",
          price: 79.99,
          cost_price: 45.00,
          quantity: 25,
          image_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "2",
          name: "LED Desk Lamp",
          category: "Home & Garden",
          price: 34.99,
          cost_price: 15.00,
          quantity: 12,
          image_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "3",
          name: "Coffee Mug",
          category: "Home & Garden",
          price: 12.99,
          cost_price: 6.00,
          quantity: 50,
          image_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "4",
          name: "Water Bottle",
          category: "Sports",
          price: 19.99,
          cost_price: 10.00,
          quantity: 30,
          image_url: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];
      setStoredProducts(sampleProducts);
      return sampleProducts;
    }
  } catch {
    return [];
  }
};

const setStoredProducts = (products: Product[]) => {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
};

export function useProducts() {
  const queryClient = useQueryClient();

  const productsQuery = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 100));
      return getStoredProducts();
    },
  });

  const addProduct = useMutation({
    mutationFn: async (product: ProductInsert) => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 200));

      const newProduct: Product = {
        id: Date.now().toString(),
        name: product.name,
        category: product.category || 'General',
        price: product.price,
        cost_price: product.cost_price,
        quantity: product.quantity,
        image_url: product.image_url || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const currentProducts = getStoredProducts();
      const updatedProducts = [...currentProducts, newProduct];
      setStoredProducts(updatedProducts);

      return newProduct;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      toast.success("Product added successfully");
    },
    onError: (error: any) => toast.error(error.message),
  });

  const updateProduct = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Product> & { id: string }) => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 200));

      const currentProducts = getStoredProducts();
      const productIndex = currentProducts.findIndex(p => p.id === id);

      if (productIndex === -1) {
        throw new Error('Product not found');
      }

      const updatedProduct = {
        ...currentProducts[productIndex],
        ...updates,
        updated_at: new Date().toISOString(),
      };

      currentProducts[productIndex] = updatedProduct;
      setStoredProducts(currentProducts);

      return updatedProduct;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      toast.success("Product updated");
    },
    onError: (error: any) => toast.error(error.message),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 200));

      const currentProducts = getStoredProducts();
      const filteredProducts = currentProducts.filter(p => p.id !== id);

      if (filteredProducts.length === currentProducts.length) {
        throw new Error('Product not found');
      }

      setStoredProducts(filteredProducts);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      toast.success("Product deleted");
    },
    onError: (error: any) => toast.error(error.message),
  });

  return {
    products: productsQuery.data ?? [],
    isLoading: productsQuery.isLoading,
    addProduct,
    updateProduct,
    deleteProduct
  };
}
