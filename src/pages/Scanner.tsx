import { useState, useRef, useCallback, useEffect } from "react";
import "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProducts } from "@/hooks/useProducts";
import { useNavigate } from "react-router-dom";
import { Camera, ScanLine, Save } from "lucide-react";
import { toast } from "sonner";
import { useDropzone } from 'react-dropzone';
import productKeywordDB from "@/data/productKeywordDB.json";

interface ProductKeywordMapping {
  keywords: string[];
  product: {
    name: string;
    category: string;
    price: string;
    cost_price: string;
    confidence: number;
  };
}

const productKeywordMappings = productKeywordDB as ProductKeywordMapping[];

const CATEGORIES = ["Electronics", "Clothing", "Food & Beverages", "Health & Beauty", "Home & Garden", "Sports", "Toys", "General"];

export default function Scanner() {
  const navigate = useNavigate();
  const { addProduct } = useProducts();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streaming, setStreaming] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scannedData, setScannedData] = useState<{
    name: string;
    category: string;
    price: string;
    cost_price: string;
    quantity: string;
    confidence?: number;
  } | null>(null);
  const [model, setModel] = useState<mobilenet.MobileNet | null>(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [predictionLabels, setPredictionLabels] = useState<string[]>([]);
  const [modelSource, setModelSource] = useState<string>("Loading");
  const MODEL_URL = `${import.meta.env.BASE_URL}models/mobilenet/model.json`;

  useEffect(() => {
    let cancelled = false;

    const loadModel = async () => {
      try {
        const loadedModel = await mobilenet.load({ version: 2, modelUrl: MODEL_URL });
        if (!cancelled) {
          setModel(loadedModel);
          setModelSource("Local");
          toast.success("AI model loaded from local asset.");
        }
      } catch (localError) {
        console.warn("Local AI model failed to load, falling back to online model.", localError);

        try {
          const loadedModel = await mobilenet.load({ version: 2, alpha: 1.0 });
          if (!cancelled) {
            setModel(loadedModel);
            setModelSource("Online");
            toast.success("AI model loaded from online source.");
          }
        } catch (onlineError) {
          console.error("Online AI model also failed to load", onlineError);
          if (!cancelled) {
            setModelSource("Unavailable");
            toast.error("AI model could not load locally or online. Check your network or model files.");
          }
        }
      } finally {
        if (!cancelled) {
          setAiLoading(false);
        }
      }
    };

    loadModel();

    return () => {
      cancelled = true;
    };
  }, [MODEL_URL]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreaming(true);
      }
    } catch {
      toast.error("Unable to access camera. Please allow camera permissions.");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setStreaming(false);
  }, []);

  const capture = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const imageData = canvas.toDataURL("image/jpeg");
    setCapturedImage(imageData);
    stopCamera();
    analyzeImage(imageData);
  }, [stopCamera, model]);

  const analyzeImage = async (imageData?: string) => {
    if (!imageData) return;
    if (!model) {
      toast.info("AI model is still loading. Please wait and try again.");
      return;
    }

    toast.info("Analyzing product image with AI...");

    try {
      setPredictionLabels([]);
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = imageData;

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Failed to load image for AI analysis"));
      });

      const predictions = await model.classify(image);
      const mappedProduct = mapPredictionsToProduct(predictions.map((prediction) => ({ className: prediction.className, probability: prediction.probability })));

      setPredictionLabels(predictions.map((prediction) => `${prediction.className} (${Math.round(prediction.probability * 100)}%)`));
      setScannedData({ ...mappedProduct, quantity: "1" });
      toast.success(`AI detected: ${mappedProduct.name} (${mappedProduct.confidence}% confidence)`);
    } catch (error) {
      console.error("AI classification error:", error);
      toast.error("AI classification failed. Using fallback detection.");
      fallbackColorDetection();
    }
  };

  const handleSave = () => {
    if (!scannedData || !scannedData.name.trim()) {
      toast.error("Please enter a product name");
      return;
    }
    addProduct.mutate(
      {
        name: scannedData.name,
        category: scannedData.category,
        price: parseFloat(scannedData.price) || 0,
        cost_price: parseFloat(scannedData.cost_price) || 0,
        quantity: parseInt(scannedData.quantity) || 0,
      },
      { onSuccess: () => navigate("/inventory") }
    );
  };

  const reset = () => {
    setCapturedImage(null);
    setScannedData(null);
    setPredictionLabels([]);
    stopCamera();
  };

  const mapPredictionsToProduct = (predictions: { className: string; probability: number }[]) => {
    const lowerDetections = predictions
      .flatMap((prediction) => prediction.className.toLowerCase().split(/,|\sand\s|\//))
      .map((label) => label.trim());

    const mostLikelyConfidence = predictions.length ? Math.round(predictions[0].probability * 100) : 50;

    for (const mapping of productKeywordMappings) {
      if (lowerDetections.some((d) => mapping.keywords.some((keyword) => d.includes(keyword)))) {
        return { ...mapping.product, confidence: mostLikelyConfidence };
      }
    }

    if (lowerDetections.some((d) => ['electronic', 'device', 'gadget', 'television', 'watch'].includes(d))) {
      return { name: "Electronic Device", category: "Electronics", price: "99.99", cost_price: "60.00", confidence: mostLikelyConfidence };
    }

    if (lowerDetections.some((d) => ['food', 'drink', 'beverage', 'pizza', 'sandwich', 'soda'].includes(d))) {
      return { name: "Food Item", category: "Food & Beverages", price: "9.99", cost_price: "5.00", confidence: mostLikelyConfidence };
    }

    return { name: "Generic Product", category: "General", price: "29.99", cost_price: "15.00", confidence: mostLikelyConfidence };
  };

  const fallbackColorDetection = () => {
    // Fallback color-based detection
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let r = 0, g = 0, b = 0;
        const pixelCount = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }

        r = Math.floor(r / pixelCount);
        g = Math.floor(g / pixelCount);
        b = Math.floor(b / pixelCount);

        let detectedProduct;

        if (r < 100 && g < 100 && b < 100) {
          detectedProduct = { name: "Wireless Bluetooth Headphones", category: "Electronics", price: "79.99", cost_price: "45.00", confidence: 70 };
        } else if (r > 200 && g > 200 && b > 200) {
          detectedProduct = { name: "Coffee Mug", category: "Home & Garden", price: "12.99", cost_price: "6.00", confidence: 70 };
        } else if (b > r + 30 && b > g + 30) {
          detectedProduct = { name: "Water Bottle", category: "Sports", price: "19.99", cost_price: "10.00", confidence: 70 };
        } else {
          detectedProduct = { name: "LED Desk Lamp", category: "Home & Garden", price: "34.99", cost_price: "15.00", confidence: 70 };
        }

        setScannedData({ ...detectedProduct, quantity: "1" });
        toast.success(`Fallback detection: ${detectedProduct.name}`);
      }
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    const reader = new FileReader();

    reader.onload = () => {
      const base64Image = reader.result as string;
      setCapturedImage(base64Image);
      analyzeImage(base64Image);
    };

    if (file) {
      reader.readAsDataURL(file);
    }
  }, [model]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png']
    }
  });

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in text-left">
        <div className="space-y-3 rounded-3xl border border-border/50 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 p-6 shadow-lg shadow-slate-900/10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">AI Product Scanner</h1>
              <p className="mt-2 text-sm text-muted-foreground">Upload or capture an image and let AI suggest product details.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={modelSource === "Unavailable" ? "destructive" : "secondary"}>
                Model: {modelSource}
              </Badge>
              {modelSource === "Online" && <Badge variant="secondary">Online fallback</Badge>}
              {modelSource === "Local" && <Badge variant="default">Local asset</Badge>}
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-secondary/70 p-4 border border-border/50">
            <p className="text-sm text-muted-foreground">Tip: Upload clear product images on a plain background for the best AI suggestions.</p>
          </div>
        </div>

        {!capturedImage && !scannedData && (
          <Card className="border-border/50 shadow-lg shadow-slate-900/10">
            <CardHeader>
              <CardTitle>Upload or Drag & Drop an Image</CardTitle>
              <CardDescription>
                Drag and drop an image file here, or click to select one.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                {...getRootProps({
                  className: 'border-2 border-dashed border-border/50 bg-background hover:border-primary hover:bg-accent/10 cursor-pointer p-8 rounded-3xl text-center transition',
                })}
              >
                <input {...getInputProps()} />
                <p className="text-sm text-muted-foreground">Drop image here or click to choose a file.</p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm text-primary">
                  <Camera className="h-4 w-4" /> Browse files or capture from camera
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {capturedImage && (
          <div className="space-y-4 rounded-3xl border border-border/50 bg-background/70 p-4 shadow-lg shadow-slate-900/10 backdrop-blur-xl">
            <div className="mx-auto w-full max-w-xl rounded-3xl border border-border/40 bg-slate-950/10 p-4">
              <img
                src={capturedImage}
                alt="Captured"
                className="mx-auto max-h-[360px] max-w-full object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={reset} variant="outline">Reset</Button>
              <Button onClick={() => analyzeImage(capturedImage)}>Re-scan</Button>
            </div>
          </div>
        )}

        {scannedData && (
          <Card className="border-border/50 shadow-lg shadow-slate-900/10">
            <CardHeader>
              <CardTitle>Scanned Product</CardTitle>
              <CardDescription>Review AI suggestions and adjust details before saving.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictionLabels.length > 0 && (
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-secondary/60 p-4 text-sm text-muted-foreground">
                    <div className="font-semibold text-foreground">AI predictions</div>
                    <div className="flex flex-wrap gap-2">
                      {predictionLabels.map((label) => (
                        <Badge key={label} variant="outline">{label}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <Label>Name</Label>
                  <Input value={scannedData.name} onChange={(e) => setScannedData({ ...scannedData, name: e.target.value })} />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={scannedData.category} onValueChange={(value) => setScannedData({ ...scannedData, category: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Price</Label>
                  <Input type="number" value={scannedData.price} onChange={(e) => setScannedData({ ...scannedData, price: e.target.value })} />
                </div>
                <div>
                  <Label>Cost Price</Label>
                  <Input type="number" value={scannedData.cost_price} onChange={(e) => setScannedData({ ...scannedData, cost_price: e.target.value })} />
                </div>
                <div>
                  <Label>Quantity</Label>
                  <Input type="number" value={scannedData.quantity} onChange={(e) => setScannedData({ ...scannedData, quantity: e.target.value })} />
                </div>
                <Button variant="default" onClick={handleSave} className="mt-4 w-full">Save Product</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <video ref={videoRef} autoPlay playsInline className="w-full h-auto rounded-md" hidden={!streaming} />
        <canvas ref={canvasRef} className="hidden" />

        {!streaming && !capturedImage && (
          <Button onClick={startCamera} className="mt-4 flex items-center justify-center gap-2"><Camera className="h-4 w-4" />Start Camera</Button>
        )}

        {streaming && (
          <Button onClick={capture} className="mt-4 flex items-center justify-center gap-2"><ScanLine className="h-4 w-4" />Capture</Button>
        )}
      </div>
    </DashboardLayout>
  );
}
