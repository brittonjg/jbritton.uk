import { cvPdfPath } from "@/lib/constants";
import Button from "@/components/ui/Button";
import { DownloadIcon } from "@/components/ui/icons";

export default function DownloadButton() {
  return (
    <Button href={cvPdfPath} download className="no-print shrink-0">
      <DownloadIcon className="size-4" />
      Download PDF
    </Button>
  );
}
