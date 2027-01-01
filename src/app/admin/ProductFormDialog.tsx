"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/app/components/ui/dialog";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import { Switch } from "@/app/components/ui/switch";
import { Textarea } from "@/app/components/ui/textarea";
import {
  STOCK_LEVELS,
  STOCK_LEVEL_LABELS,
  STOCK_LEVEL_BADGE_CLASSES,
  deriveStockLevel,
  normalizeStockLevel,
} from "@/lib/stockLimits";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/select";
import { Plus, Trash2, Upload, Info, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { ProductImage, Variant } from "@/lib/staticData";
import { uploadImageFile } from "@/lib/clientImageUpload";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface VariantOption {
  id: string;
  name: string;
  values: string[];
  valuesInput?: string;
}

interface CatalogVariant {
  id: string;
  label: string;
  price: number | string;
  stock_level?: string;
}

interface CatalogProduct {
  id: string;
  name: string;
  value_pack?: boolean;
  variants: CatalogVariant[];
}

interface PackItemRow {
  variantId: string;
  quantity: number;
  productName: string;
  variantLabel: string;
  stockLevel: string;
}

interface ProductFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  editingProduct?: any;
  inline?: boolean;
}

export default function ProductFormDialog({
  open,
  onClose,
  onSaved,
  editingProduct,
  inline = false,
}: ProductFormDialogProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [productLoaded, setProductLoaded] = useState(false);
  
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [primaryNewImage, setPrimaryNewImage] = useState<number | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [variants, setVariants] = useState<Array<Variant & { imageFile?: File; imagePreview?: string }>>([]);
  
  const [careLevel, setCareLevel] = useState("");
  const [light, setLight] = useState("");
  const [co2, setCo2] = useState("");
  const [avgSize, setAvgSize] = useState("");
  const [origin, setOrigin] = useState("");

  // --- Value pack state ---
  const [isValuePack, setIsValuePack] = useState(false);
  const [packSyncStock, setPackSyncStock] = useState(true);
  const [packItems, setPackItems] = useState<PackItemRow[]>([]);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [addProductId, setAddProductId] = useState("");
  const [addVariantId, setAddVariantId] = useState("");
  const [addQty, setAddQty] = useState(1);

  useEffect(() => {
    if (open) {
      resetForm();
      setProductLoaded(!editingProduct);
      fetchCategories();
      fetchCatalog();
      if (editingProduct) {
        loadProductData();
      } else {
        resetForm();
      }
    }
  }, [open, editingProduct]);

  const fetchCatalog = async () => {
    try {
      const response = await fetch("/api/products");
      const data = await response.json();
      setCatalog(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching product catalog:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch("/api/categories");
      const data = await response.json();
      if (!response.ok || !Array.isArray(data)) throw new Error("Failed to load categories");
      setCategories(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const loadProductData = async () => {
    try {
      const response = await fetch(`/api/products/${editingProduct.id}`);
      if (!response.ok) throw new Error(`Failed to load product (${response.status})`);
      const data = await response.json();
      if (!response.ok || !data || typeof data !== "object") throw new Error("Failed to load product");
      
      setName(data.name);
      setSlug(data.slug);
      setCategoryId(data.category_id?.toString() || "");
      setShortDescription(data.short_description || "");
      setFullDescription(data.full_description || "");
      
      if (data.images && data.images.length > 0) {
        setProductImages(data.images);
      } else if (data.img) {
        setProductImages([{ image_url: data.img, is_primary: true, alt_text: data.name }]);
      }
      
      const rawVariants = typeof data.variants === "string" ? JSON.parse(data.variants) : (data.variants || []);


      const loadedVariants = rawVariants.map((v: any) => {
        const rawId = String(v.id || "");
        const variantId = rawId;
        return {
          id: variantId || Math.random().toString(),
          label: v.label,
          price: parseFloat(v.price),
          stock_level: v.stock_level || "none",
          image_url: v.image_url,
        };
      });

      setVariants(loadedVariants);

      // --- Value pack ---
      const packFlag = data.value_pack === true || data.value_pack === "t";
      if (packFlag) {
        // A pack has exactly one variant holding its price — keep only the
        // first (preserving its id so the DB row is updated, not recreated).
        setVariants(
          loadedVariants.length > 0
            ? [loadedVariants[0]]
            : [{ id: "pack", label: "Value Pack", price: 0, stock_level: "none" }],
        );
      }
      setIsValuePack(packFlag);
      setPackSyncStock(
        data.value_pack_sync_stock === true || data.value_pack_sync_stock === "t",
      );
      const rawPackItems = Array.isArray(data.pack_items) ? data.pack_items : [];
      setPackItems(
        rawPackItems.map((item: any) => ({
          variantId: String(item.variant_id || item.variantId || ""),
          quantity: Math.max(1, parseInt(String(item.quantity), 10) || 1),
          productName: String(item.product_name || "Unknown product"),
          variantLabel: String(item.variant_label || ""),
          stockLevel: String(item.stock_level || "none"),
        })),
      );

      setCareLevel(data.attributes?.["Care Level"] || "");
      setLight(data.attributes?.["Light"] || "");
      setCo2(data.attributes?.["CO2"] || "");
      setAvgSize(data.attributes?.["Average Size"] || "");
      setOrigin(data.attributes?.["Origin"] || "");

      const loadedOptionNamesVal = data.attributes?.["Variant Options"];
      let loadedOptionNames = [];
      if (loadedOptionNamesVal) {
        try {
          loadedOptionNames = JSON.parse(loadedOptionNamesVal);
        } catch {
          loadedOptionNames = [];
        }
      }

      if (loadedOptionNames.length > 0) {
        const constructedOptions = loadedOptionNames.map((name: string, idx: number) => {
          const values = Array.from(new Set(
            loadedVariants.map((v: any) => v.label.split(" / ")[idx]?.trim()).filter(Boolean)
          ));
            return {
              id: `opt_${Date.now()}_${idx}`,
              name,
              values,
              valuesInput: values.join(", ")
            };
        });
        setVariantOptions(constructedOptions);
      }
      setProductLoaded(true);
    } catch (error) {
      console.error("Error loading product:", error);
      toast.error("Failed to load product data");
    }
  };

  const resetForm = () => {
    setName("");
    setSlug("");
    setCategoryId("");
    setShortDescription("");
    setFullDescription("");
    setProductImages([]);
    setImageFiles([]);
    setImagePreviews([]);
    setPrimaryNewImage(null);
    setUploadProgress({});
    setVariantOptions([]);
    setVariants([]);
    setCareLevel("");
    setLight("");
    setCo2("");
    setAvgSize("");
    setOrigin("");
    setIsValuePack(false);
    setPackSyncStock(true);
    setPackItems([]);
    setAddProductId("");
    setAddVariantId("");
    setAddQty(1);
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!editingProduct) {
      setSlug(generateSlug(value));
    }
  };

  const handleProductImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    // Build the previews synchronously so a preview always stays paired with
    // its file: FileReader callbacks can finish out of order, which would
    // upload one photo under another's progress bar (and primary slot).
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews((prev) => [...prev, ...previews]);
    setImageFiles((prev) => [...prev, ...files]);
  };

  const handleVariantImageChange = (variantId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = () => {
      setVariants(prev => 
        prev.map(v => 
          v.id === variantId 
            ? { ...v, imageFile: file, imagePreview: reader.result as string } 
            : v
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const addVariantOption = () => {
    setVariantOptions([
      ...variantOptions,
      { id: Date.now().toString(), name: "", values: [], valuesInput: "" },
    ]);
  };

  const updateVariantOption = (id: string, field: "name" | "values" | "valuesInput", value: any) => {
    setVariantOptions(
      variantOptions.map((opt) =>
        opt.id === id ? { ...opt, [field]: value } : opt
      )
    );
  };

  const removeVariantOption = (id: string) => {
    setVariantOptions(variantOptions.filter((opt) => opt.id !== id));
  };

  const generateVariants = () => {
    if (variantOptions.length === 0) {
      toast.error("Add at least one variant option");
      return;
    }

    const parsedOptions = variantOptions.map((opt) => {
      const raw = typeof opt.valuesInput === "string" && opt.valuesInput.length > 0
        ? opt.valuesInput
        : opt.values.join(",");
      const values = raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      return { ...opt, valuesParsed: values } as any;
    });

    for (const opt of parsedOptions) {
      if (!opt.name.trim()) {
        toast.error("All variant options must have a name");
        return;
      }
      if (!opt.valuesParsed || opt.valuesParsed.length === 0) {
        toast.error(`Add values for "${opt.name}"`);
        return;
      }
    }

    const combinations: string[][] = [[]];
    for (const opt of parsedOptions) {
      const newCombinations: string[][] = [];
      for (const combo of combinations) {
        for (const value of opt.valuesParsed) {
          newCombinations.push([...combo, value]);
        }
      }
      combinations.length = 0;
      combinations.push(...newCombinations);
    }

    const newVariants: Array<Variant & { imageFile?: File; imagePreview?: string }> = combinations.map((combo, index) => {
      const label = combo.join(" / ");
      return variants.find((variant) => variant.label === label) || {
        id: `var_${Date.now()}_${index}`, label, price: 0, stock_level: "none",
      };
    });
    if (editingProduct && variants.some((variant) => !newVariants.some((next) => next.id === variant.id)) &&
        !confirm("Generating these variants will remove existing variants that no longer match. Continue?")) return;

    setVariants(newVariants);
    toast.success(`Generated ${newVariants.length} variants`);
  };

  const addSingleVariant = () => {
    setVariants([
      ...variants,
      {
        id: `var_${Date.now()}`,
        label: "",
        price: 0,
        stock_level: "none",
      },
    ]);
  };

  const updateVariant = (id: string, field: keyof (Variant & { imageFile?: File; imagePreview?: string }), value: any) => {
    setVariants(
      variants.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    );
  };

  const removeVariant = (id: string) => {
    setVariants(variants.filter((v) => v.id !== id));
  };

  // --- Value pack handlers ---

  // Packs have a single price point, so switching to pack mode collapses the
  // variant list to one "Value Pack" variant (keeping the first variant's id
  // when editing, so the existing DB row is updated rather than recreated).
  const enterPackMode = () => {
    setIsValuePack(true);
    setVariantOptions([]);
    setVariants((prev) => {
      const first = prev[0];
      return [
        {
          id: first?.id || "pack",
          label: "Value Pack",
          price: first?.price || 0,
          stock_level: first?.stock_level || "none",
        },
      ];
    });
  };

  const exitPackMode = () => {
    setIsValuePack(false);
  };

  const addPackItem = () => {
    if (!addProductId || !addVariantId) {
      toast.error("Pick a product and variant to add");
      return;
    }
    if (packItems.some((item) => item.variantId === addVariantId)) {
      toast.error("That variant is already in the pack");
      return;
    }
    const product = catalog.find((p) => p.id === addProductId);
    const variant = product?.variants.find((v) => v.id === addVariantId);
    if (!product || !variant) {
      toast.error("Could not find that variant");
      return;
    }
    setPackItems((prev) => [
      ...prev,
      {
        variantId: variant.id,
        quantity: Math.min(99, Math.max(1, addQty || 1)),
        productName: product.name,
        variantLabel: variant.label,
        stockLevel: variant.stock_level || "none",
      },
    ]);
    setAddProductId("");
    setAddVariantId("");
    setAddQty(1);
  };

  const removePackItem = (variantId: string) => {
    setPackItems((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const setPrimaryImage = (index: number) => {
    setPrimaryNewImage(index >= productImages.length ? index - productImages.length : null);
    setProductImages(prev => prev.map((img, i) => ({
      ...img,
      is_primary: i === index
    })));
  };

  const removeProductImage = (index: number) => {
    if (imagePreviews.length > 0 && index >= productImages.length) {
      const removed = index - productImages.length;
      const removedWasPrimary = primaryNewImage === removed;
      setImagePreviews(prev => prev.filter((_, i) => i !== removed));
      setImageFiles(prev => prev.filter((_, i) => i !== removed));

      if (removedWasPrimary) {
        // Promote another new image when one remains; otherwise fall back to
        // an existing gallery image so the product never loses its hero.
        if (imageFiles.length > 1) {
          setPrimaryNewImage(0);
        } else {
          setPrimaryNewImage(null);
          setProductImages(prev =>
            prev.length ? prev.map((img, i) => ({ ...img, is_primary: i === 0 })) : prev,
          );
        }
      } else {
        setPrimaryNewImage(prev => prev === null ? null : prev > removed ? prev - 1 : prev);
      }
    } else {
      setProductImages(prev => {
        const removedWasPrimary = prev[index]?.is_primary;
        const remaining = prev.filter((_, i) => i !== index);
        if (removedWasPrimary && remaining.length && primaryNewImage === null) remaining[0] = { ...remaining[0], is_primary: true };
        if (removedWasPrimary && !remaining.length && imageFiles.length && primaryNewImage === null) setPrimaryNewImage(0);
        return remaining;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productLoaded) {
      toast.error("Product data has not loaded. Close and reopen the form before saving.");
      return;
    }
    
    if (!name || !slug || !categoryId) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (isValuePack) {
      if (packItems.length === 0) {
        toast.error("Add at least one item to the value pack");
        return;
      }
      const packPrice = variants[0]?.price || 0;
      if (packPrice <= 0) {
        toast.error("Set a price for the value pack");
        return;
      }
    } else {
      if (variants.length === 0) {
        toast.error("Add at least one variant");
        return;
      }

      for (const variant of variants) {
        if (!variant.label || variant.price <= 0) {
          toast.error("All variants must have a label and price");
          return;
        }
      }
    }

    setLoading(true);
    setUploadProgress({});

    try {
      // Vercel rejects a request body over ~4.5MB, so every photo is sent on
      // its own first and only the resulting URLs travel with the product.
      const newImageUrls = await Promise.all(
        imageFiles.map(async (file, index) => {
          const key = `image:${imagePreviews[index]}`;
          const result = await uploadImageFile(
            file,
            "/api/products/upload",
            (percent) =>
              setUploadProgress((prev) => ({ ...prev, [key]: percent })),
          );
          if (!result.url) {
            throw new Error(result.error || "Failed to upload image");
          }
          return result.url;
        }),
      );

      const formData = new FormData();
      formData.append("name", name);
      formData.append("slug", slug);
      formData.append("categoryId", categoryId);
      formData.append("shortDescription", shortDescription);
      formData.append("fullDescription", fullDescription);
      
      formData.append("productImages", JSON.stringify(productImages));
      if (primaryNewImage !== null) formData.append("primaryNewImage", String(primaryNewImage));
      formData.append("newImageUrls", JSON.stringify(newImageUrls));
      
      formData.append("variants", JSON.stringify(variants));
      for (const variant of variants) {
        if (!variant.imageFile) continue;
        const key = `variant:${variant.id}`;
        const result = await uploadImageFile(
          variant.imageFile,
          "/api/products/upload",
          (percent) =>
            setUploadProgress((prev) => ({ ...prev, [key]: percent })),
        );
        if (!result.url) {
          throw new Error(result.error || "Failed to upload variant image");
        }
        formData.append(`variantImageUrl_${variant.id}`, result.url);
      }

      formData.append("valuePack", isValuePack ? "true" : "false");
      formData.append(
        "valuePackSyncStock",
        isValuePack && packSyncStock ? "true" : "false",
      );
      if (isValuePack) {
        formData.append(
          "valuePackItems",
          JSON.stringify(
            packItems.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
            })),
          ),
        );
      }

      const attributesPayload: Record<string, string> = {
        "Care Level": careLevel,
        Light: light,
        CO2: co2,
        "Average Size": avgSize,
        Origin: origin,
        "Variant Options": "",
      };

      if (variantOptions.length > 0) {
        attributesPayload["Variant Options"] = JSON.stringify(
          variantOptions.map((opt) => opt.name)
        );
      }

      formData.append("attributes", JSON.stringify(attributesPayload));

      const url = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";
      const method = editingProduct ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        body: formData,
      });

      if (response.ok) {
        toast.success(
          editingProduct ? "Product updated successfully" : "Product created successfully"
        );
        onSaved();
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to save product");
      }
    } catch (error) {
      console.error("Error saving product:", error);
      toast.error(error instanceof Error ? error.message : "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  const allImages = [
    ...productImages,
    ...imagePreviews.map((preview, i) => ({ image_url: preview, is_primary: primaryNewImage === i, alt_text: `New Image ${i + 1}` } as ProductImage))
  ];

  const content = (
    <div className="w-full h-full p-6 overflow-y-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">{editingProduct ? "Edit Product" : "Create New Product"}</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
          {}
          <div className="space-y-4">
            <h3 className="font-medium">Basic Information</h3>

            <div className="flex items-center justify-between bg-primary/5 border border-primary/10 rounded-xl p-4">
              <div>
                <div className="font-medium text-sm">Value Pack</div>
                <div className="text-xs text-muted-foreground font-light">
                  Bundle several items at one price. Its stock can follow the
                  lowest item automatically.
                </div>
              </div>
              <Switch
                checked={isValuePack}
                onCheckedChange={(next) =>
                  next ? enterPackMode() : exitPackMode()
                }
                aria-label="Value Pack"
                className="flex-shrink-0"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g., Neon Tetra"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Slug *</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g., neon-tetra"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="shortDesc">Short Description</Label>
              <Input
                id="shortDesc"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief description for listings"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullDesc">Full Description</Label>
              <Textarea
                id="fullDesc"
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Detailed product description"
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Product Images</Label>
              <div className="grid grid-cols-4 gap-4 mb-4">
                {allImages.map((img, index) => {
                  const newIndex = index - productImages.length;
                  const preview = newIndex >= 0 ? imagePreviews[newIndex] : undefined;
                  const progress = preview ? uploadProgress[`image:${preview}`] : undefined;
                  return (
                  <div key={index} className="relative group">
                    <img
                      src={img.image_url}
                      alt={`Image ${index + 1}`}
                      className="w-full h-24 object-cover rounded-lg border"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      {!img.is_primary && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-white"
                          onClick={() => setPrimaryImage(index)}
                        >
                          <GripVertical className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => removeProductImage(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {img.is_primary && (
                      <div className="absolute top-2 left-2 bg-primary text-white text-[10px] px-1.5 py-0.5 rounded">
                        Primary
                      </div>
                    )}
                    {typeof progress === "number" && progress < 100 && (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full bg-primary transition-all duration-200"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
              <label className="cursor-pointer">
                <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted">
                  <Upload className="w-4 h-4" />
                  <span className="text-sm">Upload Images</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleProductImageChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {}
          {isValuePack && (
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Pack Contents</h3>
              <span className="text-xs text-muted-foreground font-light">
                {packItems.length} item{packItems.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="bg-primary/5 rounded-xl p-4 border border-primary/10 text-xs text-muted-foreground leading-relaxed">
              Pick the products and variants that make up this pack. If the
              stock setting below is on, the pack's stock level automatically
              becomes the lowest stock level among these items.
            </div>

            {packItems.length > 0 && (
              <div className="space-y-2">
                {packItems.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {item.productName}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {item.variantLabel}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      ×{item.quantity}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap ${
                        STOCK_LEVEL_BADGE_CLASSES[
                          normalizeStockLevel(item.stockLevel)
                        ]
                      }`}
                    >
                      {STOCK_LEVEL_LABELS[normalizeStockLevel(item.stockLevel)]}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removePackItem(item.variantId)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_80px_auto] gap-2 items-end p-3 border rounded-lg bg-muted/20">
              <div className="space-y-1 min-w-0">
                <Label className="text-xs">Product</Label>
                <Select
                  value={addProductId}
                  onValueChange={(value) => {
                    setAddProductId(value);
                    setAddVariantId("");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose product" />
                  </SelectTrigger>
                  <SelectContent>
                    {catalog.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1 min-w-0">
                <Label className="text-xs">Variant</Label>
                <Select
                  value={addVariantId}
                  onValueChange={setAddVariantId}
                  disabled={!addProductId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose variant" />
                  </SelectTrigger>
                  <SelectContent>
                    {(catalog.find((p) => p.id === addProductId)?.variants || [])
                      .filter((v) =>
                        !packItems.some((item) => item.variantId === v.id),
                      )
                      .map((v) => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Qty</Label>
                <Input
                  type="number"
                  min="1"
                  max="99"
                  value={addQty}
                  onChange={(e) => setAddQty(parseInt(e.target.value, 10) || 1)}
                />
              </div>
              <Button type="button" variant="outline" onClick={addPackItem}>
                <Plus className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>

            {variants[0] && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="packPrice">Pack Price *</Label>
                <Input
                  id="packPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 25.00"
                  value={variants[0].price || ""}
                  onChange={(e) =>
                    updateVariant(
                      variants[0].id,
                      "price",
                      parseFloat(e.target.value) || 0,
                    )
                  }
                />
              </div>
              {!packSyncStock && (
                <div className="space-y-2">
                  <Label>Stock Level</Label>
                  <select
                    aria-label="Pack Stock Level"
                    value={variants[0].stock_level ?? "none"}
                    onChange={(e) =>
                      updateVariant(variants[0].id, "stock_level", e.target.value)
                    }
                    className="h-9 rounded-md border px-3 w-full"
                  >
                    {STOCK_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {STOCK_LEVEL_LABELS[level]}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            )}

            <div className="flex items-center justify-between bg-card border border-border rounded-xl p-4">
              <div>
                <div className="font-medium text-sm">
                  Keep stock at the lowest product stock
                </div>
                <div className="text-xs text-muted-foreground font-light">
                  If one item is low stock the pack is low stock; if one is out
                  of stock the pack is out of stock.
                </div>
              </div>
              <Switch
                checked={packSyncStock}
                onCheckedChange={setPackSyncStock}
                aria-label="Keep stock at the lowest product stock"
                className="flex-shrink-0"
              />
            </div>

            {packSyncStock && (
              <div className="text-xs text-muted-foreground font-light">
                Pack stock will be:{" "}
                <span
                  className={`font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    STOCK_LEVEL_BADGE_CLASSES[
                      deriveStockLevel(packItems.map((i) => i.stockLevel))
                    ]
                  }`}
                >
                  {
                    STOCK_LEVEL_LABELS[
                      deriveStockLevel(packItems.map((i) => i.stockLevel))
                    ]
                  }
                </span>
              </div>
            )}
          </div>
          )}

          {}
          {!isValuePack && (
          <>
          <div className="space-y-4 border-t pt-4">
            <div className="bg-primary/5 rounded-xl p-4 border border-primary/10 text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-primary flex items-center gap-1.5 mb-1.5">
                <Info className="w-3.5 h-3.5" /> Dynamic Variant Combinations Guide
              </span>
              To create multiple dropdowns for customers, define options here. For example:
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                <li>Option Name: <code className="bg-muted px-1 rounded text-primary">Size</code> with values: <code className="bg-muted px-1 rounded">S, M, L</code></li>
                <li>Option Name: <code className="bg-muted px-1 rounded text-primary">Color</code> with values: <code className="bg-muted px-1 rounded">Red, Blue</code></li>
              </ul>
              Click <strong>Generate Variants</strong> below to automatically calculate all unique combinations. You can then specify the custom price and stock for each combo!
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Variant Options</h3>
              <Button type="button" variant="outline" size="sm" onClick={addVariantOption}>
                <Plus className="w-4 h-4 mr-2" />
                Add Option
              </Button>
            </div>

            {variantOptions.map((opt) => (
              <div key={opt.id} className="flex gap-4 items-start p-4 border rounded-lg">
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Option name (e.g., Size, Color)"
                    value={opt.name}
                    onChange={(e) => updateVariantOption(opt.id, "name", e.target.value)}
                  />
                  <Input
                    placeholder="Values separated by commas (e.g., S, M, L)"
                    value={opt.valuesInput ?? opt.values.join(", ")}
                    onChange={(e) => updateVariantOption(opt.id, "valuesInput", e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeVariantOption(opt.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}

            {variantOptions.length > 0 && (
              <Button type="button" onClick={generateVariants} variant="secondary">
                Generate Variants
              </Button>
            )}
          </div>

          {}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Variants *</h3>
              <Button type="button" variant="outline" size="sm" onClick={addSingleVariant}>
                <Plus className="w-4 h-4 mr-2" />
                Add Variant
              </Button>
            </div>

            {variants.map((variant) => {
              const variantProgress = uploadProgress[`variant:${variant.id}`];
              return (
              <div key={variant.id} className="flex gap-4 items-center p-4 border rounded-lg">
                <div className="flex-1 grid grid-cols-5 gap-4">
                  <Input
                    placeholder="Label (e.g., Small / Red)"
                    value={variant.label}
                    onChange={(e) => updateVariant(variant.id, "label", e.target.value)}
                  />
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Price"
                    value={variant.price || ""}
                    onChange={(e) =>
                      updateVariant(variant.id, "price", parseFloat(e.target.value) || 0)
                    }
                  />
                  <select
                    aria-label="Stock Level"
                    value={variant.stock_level ?? "none"}
                    onChange={(e) => updateVariant(variant.id, "stock_level", e.target.value)}
                    className="h-9 rounded-md border px-3"
                  >
                    {STOCK_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {STOCK_LEVEL_LABELS[level]}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col gap-1">
                      {(variant.imagePreview || variant.image_url) && (
                        <img
                          src={variant.imagePreview || variant.image_url}
                          alt={variant.label}
                          className="w-12 h-12 object-cover rounded"
                        />
                      )}
                      {typeof variantProgress === "number" && variantProgress < 100 && (
                        <div className="h-1.5 w-12 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-primary transition-all duration-200"
                            style={{ width: `${variantProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <label className="cursor-pointer">
                      <div className="flex items-center gap-1 px-2 py-1 border rounded hover:bg-muted text-xs">
                        <Upload className="w-3 h-3" />
                        <span>Image</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleVariantImageChange(variant.id, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeVariant(variant.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
              );
            })}
          </div>
          </>
          )}

          {}
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-medium">Product Attributes</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="careLevel">Care Level</Label>
                <Input
                  id="careLevel"
                  value={careLevel}
                  onChange={(e) => setCareLevel(e.target.value)}
                  placeholder="e.g., Easy, Moderate, Expert"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="light">Light Requirements</Label>
                <Input
                  id="light"
                  value={light}
                  onChange={(e) => setLight(e.target.value)}
                  placeholder="e.g., Low, Medium, High"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="co2">Needs CO2?</Label>
                <select
                  id="co2"
                  value={co2}
                  onChange={(e) => setCo2(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-2 text-sm"
                >
                  <option value="">Not set</option>
                  <option value="No">No, grows without CO2</option>
                  <option value="Helpful">Helpful, grows better with CO2</option>
                  <option value="Yes">Yes, needs CO2</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="avgSize">Average Size</Label>
                <Input
                  id="avgSize"
                  value={avgSize}
                  onChange={(e) => setAvgSize(e.target.value)}
                  placeholder="e.g., 2-3 inches"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="origin">Origin</Label>
                <Input
                  id="origin"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="e.g., South America"
                />
              </div>
            </div>
          </div>

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading} className="mr-2">
            Cancel
          </Button>
          <Button type="submit" disabled={loading || !productLoaded} form={undefined} onClick={() => {}}>
            {loading ? "Saving..." : editingProduct ? "Update Product" : "Create Product"}
          </Button>
        </div>
      </form>
    </div>
  );

  if (inline) {
    return <div className="bg-background border border-border rounded-2xl">{content}</div>;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="top-0 left-0 translate-x-0 translate-y-0 w-full h-screen max-w-none rounded-none m-0 p-6 overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingProduct ? "Edit Product" : "Create New Product"}</DialogTitle>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
