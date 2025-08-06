import os
import json
from typing import List, Dict, Optional
from pydantic import BaseModel, Field
from openai import OpenAI
from dotenv import load_dotenv
import pandas as pd
from concurrent.futures import ThreadPoolExecutor

# Load environment variables
load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class Variant(BaseModel):
    chromosome: str
    position: int
    reference: str
    alternate: str
    gene: str
    transcript: str
    protein_change: Optional[str] = None
    variant_type: str
    quality_score: Optional[float] = None
    depth: Optional[int] = None
    allele_frequency: Optional[float] = None
    clinical_significance: Optional[str] = None
    cosmic_id: Optional[str] = None
    clinvar_id: Optional[str] = None
    gnomad_frequency: Optional[float] = None

class VariantAnalysisResult(BaseModel):
    variant: Variant
    predicted_impact: str
    pathogenicity_score: float = Field(..., ge=0, le=1)
    clinical_relevance: str
    therapeutic_implications: List[str]
    research_priority: bool
    acmg_classification: List[str]

class VariantAnalyzer:
    def __init__(self):
        self.cache_file = "variant_analysis_cache.json"
        self.cache = self._load_cache()
        self.system_prompt = """
        You are an expert genomic variant analyst with deep knowledge of cancer genomics and 
        molecular pathology. Analyze each variant considering:
        1. Gene function and pathway
        2. Protein domain affected by the change
        3. Known clinical associations from databases
        4. Predicted molecular consequences
        5. Potential therapeutic implications
        
        Provide detailed, evidence-based assessments following ACMG guidelines.
        """

    def _load_cache(self) -> Dict:
        try:
            with open(self.cache_file, "r") as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            return {}

    def _save_cache(self):
        with open(self.cache_file, "w") as f:
            json.dump(self.cache, f)

    def _get_cache_key(self, variant: Variant) -> str:
        return f"{variant.gene}:{variant.protein_change or variant.reference}_{variant.alternate}"

    def analyze_variant(self, variant: Variant) -> VariantAnalysisResult:
        cache_key = self._get_cache_key(variant)
        
        # Check cache first
        if cache_key in self.cache:
            return VariantAnalysisResult(**self.cache[cache_key])

        # Prepare variant data for analysis
        variant_data = variant.dict()
        
        prompt = f"""
        Analyze the following genomic variant:

        Variant Details:
        - Gene: {variant.gene}
        - Transcript: {variant.transcript}
        - Protein Change: {variant.protein_change or 'N/A'}
        - Type: {variant.variant_type}
        - Clinical Significance: {variant.clinical_significance or 'Not provided'}
        - COSMIC ID: {variant.cosmic_id or 'Not available'}
        - ClinVar ID: {variant.clinvar_id or 'Not available'}
        - gnomAD Frequency: {variant.gnomad_frequency or 'Not available'}

        Provide analysis in JSON format with these fields:
        - predicted_impact: Detailed molecular impact
        - pathogenicity_score: Number between 0-1
        - clinical_relevance: Clinical implications
        - therapeutic_implications: List of potential therapies
        - research_priority: Boolean if variant should be prioritized for research
        - acmg_classification: List of applicable ACMG criteria codes
        """

        response = client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        analysis_result = VariantAnalysisResult(variant=variant, **result)
        
        # Cache the result
        self.cache[cache_key] = analysis_result.dict()
        self._save_cache()

        return analysis_result

    def analyze_variants_batch(self, variants: List[Variant]) -> List[VariantAnalysisResult]:
        with ThreadPoolExecutor(max_workers=5) as executor:
            results = list(executor.map(self.analyze_variant, variants))
        return results

    def identify_novel_variants(self, variants: List[Variant]) -> List[VariantAnalysisResult]:
        novel_variants = [
            v for v in variants 
            if not v.clinvar_id or 
               v.clinical_significance in ['Uncertain significance', 'Conflicting interpretations']
        ]
        return self.analyze_variants_batch(novel_variants)

    def generate_variant_report(self, variants: List[VariantAnalysisResult]) -> str:
        significant_variants = [v for v in variants if v.pathogenicity_score >= 0.7]
        
        report = f"""
        # Genomic Variant Analysis Report
        ## Summary
        - Total variants analyzed: {len(variants)}
        - Pathogenic/likely pathogenic variants: {len(significant_variants)}
        - Novel variants requiring further investigation: {len([v for v in variants if v.research_priority])}

        ## Significant Findings
        """

        for var in sorted(significant_variants, key=lambda x: x.pathogenicity_score, reverse=True):
            report += f"""
        ### {var.variant.gene}: {var.variant.protein_change or var.variant.variant_type}
        - **Pathogenicity Score**: {var.pathogenicity_score:.2f}
        - **Clinical Relevance**: {var.clinical_relevance}
        - **Therapeutic Implications**: {', '.join(var.therapeutic_implications) or 'None identified'}
        - **ACMG Classification**: {', '.join(var.acmg_classification)}
        """

        return report

if __name__ == "__main__":
    # Example usage
    analyzer = VariantAnalyzer()
    
    example_variant = Variant(
        chromosome="17",
        position=7579472,
        reference="G",
        alternate="A",
        gene="TP53",
        transcript="ENST00000269305",
        protein_change="R248W",
        variant_type="SNV",
        clinical_significance="Pathogenic",
        cosmic_id="COSM10706",
        clinvar_id="RCV000014620"
    )
    
    result = analyzer.analyze_variant(example_variant)
    print(json.dumps(result.dict(), indent=2))