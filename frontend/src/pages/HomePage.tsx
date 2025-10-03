import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { BASE_API_URL } from "@/config";
import { useNavigate } from "react-router-dom";

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      // Only allow PDF or DOCX
      if (
        selected.type === "application/pdf" ||
        selected.name.endsWith(".docx")
      ) {
        setFile(selected);
        setMessage(null);
      } else {
        setFile(null);
        setMessage("❌ Only PDF or DOCX files are allowed.");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a resume file first.");
      return;
    }

    // 1 MB = 1024 * 1024 bytes
    if (file.size > 1024 * 1024) {
      setMessage("❌ File size must be less than 1 MB.");
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("resume", file);

      const res = await fetch(`${BASE_API_URL}/api/resume/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");

      setMessage("✅ Resume uploaded successfully. Interview created!");
      navigate(`/chatbox/${data.interviewId}`);
    } catch (err: any) {
      setMessage(`❌ ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 p-6">
      <Card className="w-full max-w-lg shadow-xl rounded-2xl border-0 bg-white/90 backdrop-blur-md">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold text-indigo-600">
            Upload Your Resume
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Supported formats: <b>PDF</b> and <b>DOCX</b>
          </p>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {/* File input */}
            <div className="space-y-2">
              <Label htmlFor="resume">Choose File</Label>
              <Input
                id="resume"
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileChange}
              />
              {file && (
                <p className="text-sm text-green-600">Selected: {file.name}</p>
              )}
            </div>

            {/* Upload button */}
            <Button
              onClick={handleUpload}
              disabled={uploading || !file}
              className={cn(
                "w-full flex items-center gap-2 text-white font-medium rounded-lg",
                "bg-indigo-600 hover:bg-indigo-700 transition-colors"
              )}>
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload & Start Interview
                </>
              )}
            </Button>

            {/* Message */}
            {message && (
              <div className="mt-3 text-center text-sm font-medium">
                {message}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
