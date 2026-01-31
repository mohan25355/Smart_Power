import { useState, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useDropzone } from 'react-dropzone';
import { Upload as UploadIcon, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parse, isValid } from 'date-fns';

// Add react-dropzone
import { useEffect } from 'react';

interface ParsedRow {
  date: Date;
  units: number;
}

export default function Upload() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);

  const parseCSV = (text: string): ParsedRow[] => {
    const lines = text.trim().split('\n');
    const results: ParsedRow[] = [];
    
    // Skip header if present
    const startIndex = lines[0].toLowerCase().includes('date') ? 1 : 0;
    
    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',').map(p => p.trim());
      if (parts.length < 2) continue;
      
      // Try to parse date in various formats
      let date: Date | null = null;
      const dateStr = parts[0];
      
      // Try common date formats
      const formats = ['yyyy-MM-dd', 'dd-MM-yyyy', 'MM/dd/yyyy', 'dd/MM/yyyy', 'yyyy/MM/dd'];
      for (const fmt of formats) {
        try {
          const parsed = parse(dateStr, fmt, new Date());
          if (isValid(parsed)) {
            date = parsed;
            break;
          }
        } catch {}
      }
      
      // If no format matched, try native parsing
      if (!date) {
        const nativeDate = new Date(dateStr);
        if (isValid(nativeDate)) {
          date = nativeDate;
        }
      }
      
      const units = parseFloat(parts[1]);
      
      if (date && !isNaN(units) && units >= 0) {
        results.push({ date, units });
      }
    }
    
    return results;
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    
    if (!file.name.endsWith('.csv')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a CSV file',
        variant: 'destructive',
      });
      return;
    }
    
    setIsUploading(true);
    setUploadStatus('processing');
    setUploadProgress(10);
    
    try {
      const text = await file.text();
      setUploadProgress(30);
      
      const parsed = parseCSV(text);
      
      if (parsed.length === 0) {
        throw new Error('No valid data found in CSV');
      }
      
      setParsedData(parsed);
      setUploadProgress(50);
      
      // Insert data into database
      const records = parsed.map(row => ({
        user_id: user?.id,
        consumption_date: format(row.date, 'yyyy-MM-dd'),
        units_consumed: row.units,
      }));
      
      // Upsert to handle duplicates
      const { error } = await supabase
        .from('consumption_data')
        .upsert(records, {
          onConflict: 'user_id,consumption_date',
          ignoreDuplicates: false,
        });
      
      if (error) throw error;
      
      setUploadProgress(100);
      setUploadStatus('success');
      
      toast({
        title: t.upload.success,
        description: `Successfully imported ${parsed.length} records`,
      });
      
      // Generate predictions after upload
      generatePredictions(parsed);
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus('error');
      toast({
        title: t.upload.error,
        description: error instanceof Error ? error.message : 'Failed to process file',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  }, [user?.id, t, toast]);

  const generatePredictions = async (data: ParsedRow[]) => {
    try {
      const response = await supabase.functions.invoke('ai-forecast', {
        body: {
          consumptionData: data.map(d => ({
            date: format(d.date, 'yyyy-MM-dd'),
            units: d.units,
          })),
          category: 'domestic',
          userId: user?.id,
        },
      });

      if (response.error) {
        console.error('Prediction error:', response.error);
      } else {
        toast({
          title: 'Predictions generated',
          description: '10-day forecast is now available on your dashboard',
        });
      }
    } catch (error) {
      console.error('Error generating predictions:', error);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    disabled: isUploading,
  });

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
            {t.upload.title}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t.upload.description}
          </p>
        </div>

        {/* Upload Zone */}
        <div
          {...getRootProps()}
          className={cn(
            'relative border-2 border-dashed rounded-xl p-12 transition-all cursor-pointer',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/30',
            isUploading && 'pointer-events-none opacity-70',
            uploadStatus === 'success' && 'border-accent bg-accent/5',
            uploadStatus === 'error' && 'border-destructive bg-destructive/5'
          )}
        >
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            {uploadStatus === 'processing' ? (
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
            ) : uploadStatus === 'success' ? (
              <CheckCircle className="h-12 w-12 text-accent" />
            ) : uploadStatus === 'error' ? (
              <AlertCircle className="h-12 w-12 text-destructive" />
            ) : (
              <div className="p-4 rounded-full bg-muted">
                <UploadIcon className="h-8 w-8 text-muted-foreground" />
              </div>
            )}
            
            <div className="space-y-1">
              <p className="text-lg font-medium text-foreground">
                {uploadStatus === 'processing'
                  ? t.upload.processing
                  : uploadStatus === 'success'
                  ? t.upload.success
                  : t.upload.dragDrop}
              </p>
              {uploadStatus === 'idle' && (
                <>
                  <p className="text-sm text-muted-foreground">{t.upload.or}</p>
                  <Button variant="secondary" size="sm">
                    {t.upload.browse}
                  </Button>
                </>
              )}
            </div>
          </div>
          
          {/* Progress bar */}
          {isUploading && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted overflow-hidden rounded-b-xl">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* Format info */}
        <div className="bg-muted/30 rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <FileText className="h-4 w-4" />
            CSV Format Requirements
          </div>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>Your CSV file should have two columns:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><code className="text-xs bg-muted px-1 py-0.5 rounded">date</code> - Date in YYYY-MM-DD format</li>
              <li><code className="text-xs bg-muted px-1 py-0.5 rounded">units_consumed</code> - Units consumed (kWh)</li>
            </ul>
          </div>
          <div className="bg-card rounded p-3 font-mono text-xs">
            <p className="text-muted-foreground">date,units_consumed</p>
            <p>2024-01-01,12.5</p>
            <p>2024-01-02,15.2</p>
            <p>2024-01-03,10.8</p>
          </div>
        </div>

        {/* Parsed data preview */}
        {parsedData.length > 0 && (
          <div className="bg-card rounded-xl border border-border p-4">
            <h3 className="font-medium text-foreground mb-3">
              Uploaded Data Preview ({parsedData.length} records)
            </h3>
            <div className="max-h-48 overflow-y-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground font-medium">Date</th>
                    <th className="text-right py-2 text-muted-foreground font-medium">Units (kWh)</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedData.slice(0, 10).map((row, i) => (
                    <tr key={i} className="border-b border-border/50">
                      <td className="py-2">{format(row.date, 'MMM d, yyyy')}</td>
                      <td className="text-right py-2 font-mono">{row.units.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedData.length > 10 && (
                <p className="text-center text-sm text-muted-foreground py-2">
                  ... and {parsedData.length - 10} more records
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
