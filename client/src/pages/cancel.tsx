import { Link } from "wouter";
import { XCircle, ArrowLeft, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Cancel() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 text-center">
        <div className="mb-6">
          <XCircle className="w-16 h-16 text-orange-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            ⚠️ Checkout Canceled
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            No worries! You can try again anytime. Your account remains active with free features.
          </p>
        </div>

        <div className="space-y-3">
          <Link href="/pricing" data-testid="button-try-again">
            <Button className="w-full" size="lg">
              <CreditCard className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </Link>
          
          <Link href="/" data-testid="button-back-home">
            <Button variant="outline" className="w-full" size="lg">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to App
            </Button>
          </Link>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            You can still use the free features of Frequency Shift, including the basic tuner and educational content.
          </p>
        </div>
      </div>
    </div>
  );
}