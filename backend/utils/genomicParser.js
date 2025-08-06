const fs = require('fs');
const { parse } = require('csv-parse/sync');
const vcfParser = require('vcf-parser');
const { Variant } = require('../models/Variant');

class GenomicParser {
  static parseVCF(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const parsed = vcfParser(fileContent);
      
      return parsed.records.map(record => {
        const info = record.INFO;
        return new Variant({
          chromosome: record.CHROM,
          position: record.POS,
          reference: record.REF,
          alternate: record.ALT[0],
          gene: info.GENE || 'Unknown',
          transcript: info.TRANSCRIPT || 'Unknown',
          proteinChange: info.HGVS_P || '',
          variantType: this.determineVariantType(record.REF, record.ALT[0]),
          qualityScore: record.QUAL,
          depth: info.DP,
          alleleFrequency: info.AF,
          clinicalSignificance: info.CLNSIG || 'Uncertain significance',
          cosmicId: info.COSMIC_ID,
          clinvarId: info.CLNSIGID,
          gnomadFrequency: info.GNOMAD_AF,
          functionalPredictions: {
            sift: info.SIFT,
            polyphen: info.PolyPhen,
            revel: info.REVEL,
            cadd: info.CADD_PHRED
          }
        });
      });
    } catch (error) {
      console.error('Error parsing VCF:', error);
      throw error;
    }
  }

  static parseCSV(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true
      });

      return records.map(record => {
        return new Variant({
          chromosome: record.chr,
          position: parseInt(record.pos),
          reference: record.ref,
          alternate: record.alt,
          gene: record.gene,
          transcript: record.transcript,
          proteinChange: record.protein_change,
          variantType: record.variant_type,
          qualityScore: parseFloat(record.quality),
          depth: parseInt(record.depth),
          alleleFrequency: parseFloat(record.af),
          clinicalSignificance: record.clinical_significance,
          cosmicId: record.cosmic_id,
          clinvarId: record.clinvar_id,
          gnomadFrequency: parseFloat(record.gnomad_af)
        });
      });
    } catch (error) {
      console.error('Error parsing CSV:', error);
      throw error;
    }
  }

  static determineVariantType(ref, alt) {
    if (ref.length === 1 && alt.length === 1) return 'SNV';
    if (ref.length > 1 || alt.length > 1) return 'INDEL';
    return 'Other';
  }

  static async processCNVData(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true
      });

      return records.map(record => ({
        chromosome: record.chromosome,
        start: parseInt(record.start),
        end: parseInt(record.end),
        type: record.type,
        copyNumber: parseFloat(record.copy_number),
        genes: record.genes.split(','),
        clinicalSignificance: record.significance
      }));
    } catch (error) {
      console.error('Error processing CNV data:', error);
      throw error;
    }
  }

  static async processFusionData(filePath) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true
      });

      return records.map(record => ({
        gene1: record.gene1,
        gene2: record.gene2,
        breakpoint1: record.breakpoint1,
        breakpoint2: record.breakpoint2,
        transcript: record.transcript,
        predictedEffect: record.effect,
        knownInCancer: record.known_in_cancer === 'TRUE'
      }));
    } catch (error) {
      console.error('Error processing fusion data:', error);
      throw error;
    }
  }
}

module.exports = GenomicParser;